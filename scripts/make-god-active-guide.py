from pathlib import Path
from html import escape
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
import os
out=Path(os.environ.get('NEON_ACTIVE_PDF','/workspace/shared/Neon-Horizon-God-Guide-actif.pdf'))
for n,f in [('body','DejaVuSans'),('bold','DejaVuSans-Bold')]:pdfmetrics.registerFont(TTFont(n,f'/usr/share/fonts/truetype/dejavu/{f}.ttf'))
dark='#132733'; teal='#177F70'; gray='#415D67';light='#E8F3EF'; white='#FFFFFF'; W,H=letter
c=canvas.Canvas(str(out),pagesize=letter)
c.setTitle('Néon Horizon · Guide actif de God');c.setAuthor('Néon Horizon')
def box(x,y,w,h,col,r=0):
 c.setFillColor(HexColor(col))
 if r:c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
 else:c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def text(x,y,v,font='body',s=9,color=gray):
 c.setFillColor(HexColor(color));c.setFont(font,s);c.drawString(x,H-y-s,v)
def para(x,y,w,v,s=10.4,color=dark,lead=15):
 p=Paragraph(escape(v),ParagraphStyle('p',fontName='body',fontSize=s,textColor=HexColor(color),leading=lead))
 _,h=p.wrap(w,650);p.drawOn(c,x,H-y-h);return h
def page(no,over,title,desc,blocks):
 c.bookmarkPage('p'+str(no));c.addOutlineEntry(title,'p'+str(no),0)
 box(0,0,W,H,'#F5F8F6')
 box(0,0,W,157,dark);box(42,28,36,4,'#69E1C2',2)
 text(42,42,'NÉON HORIZON  /  FIRMAMENT', 'bold',9,'#8EE2CB')
 text(42,61,over,'body',8.5,'#C2D6D6')
 text(42,85,title,'bold',27,white)
 para(42,123,530,desc,9.6,'#EDF8F7',12)
 y=177
 for badge,title,content in blocks:
  y+=4
  text(42,y,badge,'bold',8,teal);text(42,y+16,title,'bold',13,dark)
  y+=36+para(42,y+36,528,content)
  box(42,y+6,528,1,'#CADBD7');y+=19
 assert y<738,(no,y)
 text(42,758,'ÉDITION ACTIVE  /  1 DÉCEMBRE 2026  /  COPIE LOCALE VÉRIFIÉE','bold',8,gray)
 text(538,758,str(no)+' / 4','bold',8,gray)
 c.showPage()
page(1,'01  ·  LA BONNE SOURCE POUR LA BONNE QUESTION','Guide actif de God','Le guide remplace les anciens bilans dans les références actives du jeu.',[
 ('À OUVRIR DANS FIRMAMENT','Un index et les dossiers complets','Ce petit guide sert d’index. Le Dossier détaillé rassemble les 118 scénarios et les liens aux cahiers complets. La Bible intégrale de 706 pages explique les 50 habitants et leurs registres de départ.'),
 ('PREUVE DE PARTIE','L’état observé l’emporte sur le papier','L’agenda est une intention de départ, pas la position d’un habitant. Un numéro ne donne pas accès au contact, une adresse ne donne pas une invitation, et une envie ne crée pas un objet. Pour les faits courants, relire la scène, les registres et les reçus de la partie.'),
 ('CONTRÔLE','Distinguer fait, diagnostic et proposition','Un témoignage ouvre une piste, pas une confirmation. Relier la preuve à la personne, au lieu, à l’objet et à la tentative concernés. Un menu ouvert, une promesse verbale ou une image de test ne prouve pas que l’action attendue s’est passée.'),
 ('HISTORIQUE','Les anciennes éditions ne guident plus God','Les originaux restent conservés séparément. Les vieux bilans, la première Bible et les anciens guides ne figurent plus dans la liste active. Dans le jeu, l’index des 118 scénarios et le Dossier détaillé donnent les constats et ce qui reste à tester.')])
page(2,'02  ·  HABITANTS','Horaires et influences','Séparer le calendrier écrit de l’activité réelle et du prochain choix.',[
 ('VÉRIFIÉ AU MOTEUR','L’agenda redémarre au bon endroit','Une conversation arrête un personnage à l’endroit où il se trouve. Ses besoins continuent pendant un échange actif, sans lui créditer un repas, du repos ou un quart. À la fin, il reprend son trajet si le plan reste valide, sinon il repart de ce même endroit.'),
 ('VÉRIFIÉ AU MOTEUR','Une interruption ne supprime pas la routine','Les autres habitants, une rencontre, un détour demandé ou la fermeture d’un lieu peuvent changer le plan. Tant qu’une demande demeure valide, elle peut reprendre après une fermeture temporaire ou un besoin urgent. Si elle est échue ou que le partenaire est parti, on reprend le plan actuel plutôt que le plan périmé.'),
 ('VÉRIFIÉ AU MOTEUR','Un accompagnement accepté reste prioritaire','Fermer le chat après un accord de marche ne doit pas renvoyer le guide à sa routine au moment de se lever. Quand le détour se termine, la personne reprend une activité pertinente, sans saut de position.'),
 ('NE PAS DÉDUIRE','Les biographies restent des repères','Une disposition, un métier ou une crainte de narration sert à écrire des réactions plausibles, pas à déduire la santé, les humeurs ni les confidences actuelles. Les liens de départ ne prouvent pas une rencontre jouée.')])
page(3,'03  ·  SAVOIR-FAIRE','Jauges et preuves','Une possibilité de suivi n’est pas une compétence acquise.',[
 ('DISPONIBLE DANS LA COPIE LOCALE','Suggérer, vérifier, créer','Dans Firmament → Angels → Dossiers des habitants → Créer une jauge de God, le bouton Suggérer une jauge tient compte du profil. Vérifie le nom et le type de preuve, puis confirme. La jauge commence à 0 XP; la proposition seule ne change rien.'),
 ('SOURCES PERMISES','S’appuyer sur une activité existante','Le pilote reconnaît trois exercices de l’école Les Repères (accessibilité, archives, réparation) et quatre résultats confirmés (ordinateur, lampe, portion de cantine, manteau). Il ne peut pas inventer un atelier, un cours ou un objet absent.'),
 ('VÉRIFIÉ EN SAUVEGARDE D’ESSAI','La bonne personne et le bon acte','La preuve doit être plus récente que l’ouverture de la jauge, concerner le bon habitant et correspondre à sa source. Elle ne compte qu’une fois. Réinitialiser les habitants conserve les définitions de God mais remet les points à zéro.'),
 ('LIMITE','Ni nombre arbitraire, ni promesse de maîtrise','Un échange, un horaire ou un mot-clé ne vaut pas une preuve de compétence. Toute autre source doit d’abord être reliée à une action que le moteur sait confirmer.')])
page(4,'04  ·  SUIVI','Du signalement à la preuve','Ne pas confondre les vérifications locales et une version publiée.',[
 ('POUR LES ANGELS','Documenter ce qui manque','Inscrire le blocage exact, le lieu et les conditions. Désigner une personne ou un Angel compétent. Vérifier la présence et le droit d’agir. Éviter d’exécuter deux fois une tâche déjà prise en charge.'),
 ('ATELIER LOCAL','Tester sans écraser la partie','L’atelier isolé compare des recettes bornées, produit un résultat contrôlé et peut refuser une candidate défectueuse. Il n’exécute pas du code arbitraire à partir du chat. Ne pas annoncer qu’une mise en ligne a eu lieu ou qu’une sauvegarde a changé sans reçu.'),
 ('RESTE À RECEVOIR','Les 118 scénarios ne sont pas tous validés','Le jeu conserve le registre de réception, avec ses essais partiels et ses dossiers ouverts. Le prologue a été franchi dans le moteur; le trajet au navigateur reste à vérifier. Les preuves visuelles de réparation du projecteur et d’arrivée au Poste ne sont pas clôturées par ce guide.'),
 ('RÈGLE DE MISE À JOUR','Le prochain changement doit avoir une preuve','Quand une règle change, actualiser l’entrée active qui la décrit et retirer le lien obsolète du menu. Conserver l’original séparément. Les essais visuels et la sauvegarde réelle restent distincts.')])
c.save()
