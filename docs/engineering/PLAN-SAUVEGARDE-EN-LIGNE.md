# Sauvegarde en ligne : plan à 0 €

> Un plan à décider. Rien n'est construit ni activé. Écrit le 30 décembre 2026. Il reprend et corrige `weekend-2026-12-25/PROPOSITION-PROGRESSION-SERVEUR.md`.

## En bref

C'est possible à 0 € pour un groupe invité de quelques centaines de personnes. Le vrai choix n'est pas technique : Skilltrail garderait pour la première fois des données d'apprenants.

## Ce qui change par rapport à la proposition du 27 décembre

| Sujet | Proposition | Vérifié le 30 décembre |
|---|---|---|
| Place gratuite | 5 Go, environ 5 000 apprenants | 5 Go par compte, mais **500 Mo par base** : environ 500 apprenants par base |
| Calcul gratuit | non précisé | 10 ms de processeur par requête : le Worker ne doit pas décompresser ni fusionner |
| Taille d'une copie | 200 Ko environ | 2 Mo au plus par ligne : une copie de 200 Ko tient |
| Si la limite du jour est dépassée | non précisé | les écritures sont refusées jusqu'au lendemain, sans facture |

Calcul : 5 copies de 200 Ko par apprenant font 1 Mo ; 500 Mo donnent 500 apprenants. Avec 2 copies, environ 1 250. Les 200 Ko viennent de la mesure du 27 décembre, que je n'ai pas refaite.

Sources : [limites D1](https://developers.cloudflare.com/d1/platform/limits/), [prix D1](https://developers.cloudflare.com/d1/platform/pricing/), [limites Workers](https://developers.cloudflare.com/workers/platform/limits/), [lieu de stockage](https://developers.cloudflare.com/d1/configuration/data-location/).

## Le principe

- Le navigateur reste la mémoire principale. Sans réseau, Academy marche comme aujourd'hui.
- Le navigateur compresse la sauvegarde complète existante et l'envoie. Le serveur range un paquet sans l'ouvrir.
- Au retour, le navigateur utilise la fusion déjà écrite et testée. Rien n'est écrasé.
- Chaque copie a un numéro. Si le serveur en a une plus récente, il refuse l'envoi et le navigateur fusionne d'abord.
- La page dit « copie en ligne du… » seulement après la réponse du serveur.

## Règles à ne pas négocier

1. Le code des apprenants ne peut jamais appeler ce serveur. Un test le prouve.
2. La base est créée dans l'Union européenne. Ce choix est impossible à changer après la création.
3. Un bouton « supprimer ma copie » marche dès le premier jour.
4. Une copie locale en conflit bloque l'envoi, comme elle bloque déjà la sauvegarde complète.

## Étapes

1. Worker et base en local seulement, avec les tests. Aucun compte touché.
2. Écran et messages, contre le serveur local.
3. Essai privé avec Théo seul, sur deux appareils. **Demande son accord et une action Cloudflare.**
4. Quelques invités, après une page d'information.

Retour arrière à chaque étape : couper l'envoi. Le travail reste dans le navigateur.

## Décisions pour Théo

1. **Garder des données d'apprenants, oui ou non ?** Conseil : oui, mais après l'essai avec trois débutants. Pour trois personnes, le fichier de sauvegarde suffit.
2. **Invités ou inscription libre ?** Conseil : invités. L'identité vient alors de Cloudflare Access, déjà en place, sans mot de passe à gérer.
3. **Combien de temps garder une copie inactive ?** Conseil : 12 mois, puis suppression.

## Pas vérifié

- L'offre exacte du compte Cloudflare de Théo et le nombre d'utilisateurs gratuits d'Access.
- Les obligations légales précises : à faire relire avant d'ouvrir à d'autres personnes.
