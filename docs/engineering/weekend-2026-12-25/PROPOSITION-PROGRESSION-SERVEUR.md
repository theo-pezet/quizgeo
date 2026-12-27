# Proposition : garder une copie de la progression sur un serveur

> Une proposition à décider, rien n'est construit ni activé. Écrite le 27 décembre 2026.

## Le problème

Toute la progression vit dans le navigateur. Elle disparaît si l'apprenant change de téléphone, efface ses données ou, sur iPhone, n'ouvre pas l'Academy pendant sept jours d'utilisation de Safari (D-334). QA12 prévient, propose un fichier à télécharger, et sait réunir deux copies. Mais l'apprenant doit y penser.

## Ce que je propose

Le navigateur reste la mémoire principale : l'Academy continue de marcher sans réseau. En plus, il envoie une copie compressée au serveur, et la redemande quand il est vide.

- **Qui est l'apprenant ?** Cloudflare Access l'identifie déjà. Un petit programme (Worker) lit cette identité, sans mot de passe à gérer ([documentation](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)).
- **Où va la copie ?** Dans D1, la base de données de Cloudflare.
- **Deux appareils ?** Chaque copie porte un numéro. Si le serveur en a une plus récente, la page réunit les deux avec la fusion déjà écrite et testée ce week-end. Elle n'écrase jamais.
- **Retour en arrière.** Le serveur garde les dernières copies. Une copie illisible est refusée sans effacer la précédente.

## Taille et coût

Mesuré sur une progression d'essai où presque tout le catalogue du 25 décembre est fait : 1,3 Mo, soit environ 200 Ko compressés.

L'offre gratuite de D1 comprend 5 Go et 100 000 écritures par jour ([tarifs](https://developers.cloudflare.com/workers/platform/pricing/)). Avec cinq copies de 200 Ko par apprenant, 5 Go contiennent environ 5 000 apprenants. Au-delà, l'offre payante commence à 5 $ par mois.

Je n'ai pas vérifié l'offre de ton compte, ni le prix de Cloudflare Access au-delà de quelques utilisateurs. C'est à regarder avant une ouverture au public : Access convient à un groupe invité, pas forcément à des inscriptions libres.

## Ce que ça change

- **Données personnelles.** Aujourd'hui, Skilltrail n'en garde aucune sur la progression. Avec cette copie, si : résultats, code écrit et notes, liés à une adresse. Il faut une page d'information, un bouton « supprimer ma copie », une durée de conservation et un stockage dans l'Union européenne.
- **Sécurité.** Le site n'a aujourd'hui aucun programme côté serveur. Celui-ci serait le premier. Le code des apprenants ne doit jamais pouvoir l'appeler : il s'exécute déjà sur une autre adresse, un test devra le prouver.

## Ordre de travail proposé

1. Un Worker avec trois actions : lire, enregistrer, supprimer. Essais en local seulement.
2. L'écran : « Sauvegardé sur cet appareil » et « Copie en ligne du… ». Jamais d'annonce avant la confirmation du serveur.
3. Un essai privé avec toi seul, sur deux appareils.
4. Ouverture à d'autres personnes, après la page d'information.

## Ce que tu as à décider

1. Veut-on garder des données d'apprenants, avec ces obligations ?
2. Les premiers utilisateurs seront-ils invités, ou l'inscription sera-t-elle libre ? La réponse change la façon de se connecter.

Si la réponse est « pas encore », QA12 reste correcte pour toi et quelques testeurs, à condition de télécharger une sauvegarde de temps en temps.
