// Pure, horizontal scene targeting. The caller still owns scene/access checks
// and must revalidate on F, not execute a target cached by an earlier HUD tick.
const DEFAULT_DISTANCE = 3.3;
const MAX_ANCHOR_OFFSET = 3;
const MAX_SUPPORT_REACH = 1.25;
const EMPTY_COLLIDERS = Object.freeze([]);
const finitePoint = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);

function validContext(context) {
  if (!finitePoint(context?.player) || !Number.isFinite(context.player.yaw)) return false;
  const distance = context.maxDistance === undefined ? DEFAULT_DISTANCE : context.maxDistance;
  return Number.isFinite(distance) && distance > 0 &&
    (context.colliders === undefined || Array.isArray(context.colliders));
}

function validCollider(c) {
  return finitePoint(c) && Number.isFinite(c.w) && Number.isFinite(c.d) && c.w > 0 && c.d > 0;
}

function contains(c, x, z) {
  return Math.abs(x - c.x) <= c.w / 2 && Math.abs(z - c.z) <= c.d / 2;
}

// Slab intersection, including thin walls. No sampled ray or temporary arrays.
// Infinity means the segment misses the rectangle; otherwise return its entry t.
function segmentEntry(ax, az, bx, bz, c) {
  let near = 0, far = 1;
  const dx = bx - ax, dz = bz - az;
  const left = c.x - c.w / 2, right = c.x + c.w / 2;
  const back = c.z - c.d / 2, front = c.z + c.d / 2;
  if (dx === 0) {
    if (ax < left || ax > right) return Infinity;
  } else {
    const t1 = (left - ax) / dx, t2 = (right - ax) / dx;
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
    if (near > far) return Infinity;
  }
  if (dz === 0) {
    if (az < back || az > front) return Infinity;
  } else {
    const t1 = (back - az) / dz, t2 = (front - az) / dz;
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
    if (near > far) return Infinity;
  }
  return near;
}

function actionScore(action, context, forwardX, forwardZ) {
  if (!finitePoint(action)) return Infinity;
  const player = context.player;
  let limit = context.maxDistance === undefined ? DEFAULT_DISTANCE : context.maxDistance;
  if (action.maxDistance !== undefined) {
    if (!Number.isFinite(action.maxDistance) || action.maxDistance <= 0) return Infinity;
    limit = Math.min(limit, action.maxDistance);
  }
  const approachDistance = Math.hypot(action.x - player.x, action.z - player.z);
  if (approachDistance > limit) return Infinity;

  const anchor = action.interactionAnchor;
  if (anchor !== undefined && !finitePoint(anchor)) return Infinity;
  const target = anchor === undefined ? action : anchor;
  const dx = target.x - player.x, dz = target.z - player.z;
  const targetDistance = Math.hypot(dx, dz);
  // An anchor aims at the visible object, never replaces its reachable approach.
  // A modest extra reach accounts for a tabletop behind the approach marker.
  if (anchor !== undefined && (Math.hypot(target.x - action.x, target.z - action.z) > MAX_ANCHOR_OFFSET ||
      targetDistance > limit + MAX_SUPPORT_REACH)) return Infinity;
  const alignment = targetDistance > 1e-7 ? (dx * forwardX + dz * forwardZ) / targetDistance : 1;
  // Broad enough for nearby doorways and props; a target directly behind the
  // player never wins. Farther lateral targets require turning towards them.
  const minAlignment = targetDistance <= .9 ? -.2 : targetDistance <= 1.75 ? .15 : .4;
  if (alignment < minAlignment) return Infinity;

  const colliders = context.colliders === undefined ? EMPTY_COLLIDERS : context.colliders;
  let endpointSupport = false;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (!validCollider(c)) return Infinity;
    // The approach has no furniture exception. This also rejects a player or
    // approach embedded in a solid, or reaching around a wall via a visual anchor.
    if (segmentEntry(player.x, player.z, action.x, action.z, c) !== Infinity) return Infinity;
    if (anchor === undefined) continue;
    const entry = segmentEntry(player.x, player.z, target.x, target.z, c);
    if (entry === Infinity) continue;
    // Only ONE compact support may contain the visual endpoint, and only its
    // final 1.25 m may be entered. Facades, thin walls and every intervening
    // collider remain opaque. XZ data cannot distinguish all furniture heights.
    if (endpointSupport || !contains(c, target.x, target.z) ||
        Math.min(c.w, c.d) < .3 || Math.max(c.w, c.d) > 5 ||
        (1 - entry) * targetDistance > MAX_SUPPORT_REACH) return Infinity;
    endpointSupport = true;
  }
  // Looking at an object matters more than being slightly closer to another.
  // Equal scores keep author order, avoiding flicker and preserving priority.
  return 1 - alignment + .35 * approachDistance / limit;
}

/**
 * Return an original action or null, without copying, sorting, invoking run,
 * mutating inputs or retaining state. x/z is the accessible approach point;
 * interactionAnchor optionally supplies the visible aim point. action.maxDistance
 * can narrow the context's range. Colliders are {x,z,w,d} rectangles in this scene.
 * Time is O(actions * colliders), auxiliary storage O(1).
 */
export function selectSceneAction(actions, context) {
  if (!Array.isArray(actions) || !validContext(context)) return null;
  const forwardX = Math.sin(context.player.yaw), forwardZ = -Math.cos(context.player.yaw);
  let best = null, bestScore = Infinity;
  for (let i = 0; i < actions.length; i++) {
    const action = actions[i], score = actionScore(action, context, forwardX, forwardZ);
    if (score < bestScore) { best = action; bestScore = score; }
  }
  // Some general room/service menus share an authored approach with a tangible
  // object. Their slightly longer range must not steal that object's prompt.
  // Resolve only the winning generic target, at the SAME approach (allowing
  // floating-point noise), without giving objects elsewhere a global bonus.
  if (best && (best.kind === 'venue' || best.kind === 'activity' || best.kind === 'apartment')) {
    let specific = null, specificScore = Infinity;
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      if (!action || (action.kind !== 'object' && action.kind !== 'repeatable') ||
          !finitePoint(action) || Math.hypot(action.x - best.x, action.z - best.z) > 1e-6) continue;
      // Reuse every availability check: a hidden, rear-facing or out-of-range
      // object never suppresses the still-usable service menu.
      const score = actionScore(action, context, forwardX, forwardZ);
      if (score < specificScore) { specific = action; specificScore = score; }
    }
    if (specific) return specific;
  }
  return best;
}

/** Recheck current geometry, pose and range immediately before using a HUD target. */
export function isSceneActionAvailable(action, context) {
  return validContext(context) && actionScore(action, context,
    Math.sin(context.player.yaw), -Math.cos(context.player.yaw)) !== Infinity;
}
