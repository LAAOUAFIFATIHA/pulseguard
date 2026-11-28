# Benchmark : le t-shirt connecté PulseGuard existe-t-il déjà ?

*Recherche web faite le 28 novembre 2026. Les sources sont en bas de page. Certains prix et statuts n'ont pas pu être confirmés : c'est indiqué à chaque fois.*

## Réponse courte

**Oui, le t-shirt qui mesure l'ECG existe déjà.** Plusieurs entreprises vendent ou testent des vêtements avec électrodes textiles : Hexoskin (Canada), Chronolife (France), Myant Skiin (Canada), BioSerenity (France), HealthWatch (Israël), Livewell (Turquie), Sensoria (États-Unis) et Polar (Finlande).

**En revanche, nous n'avons trouvé aucun produit qui réunit tout ce que fait PulseGuard :**

1. un t-shirt **personnalisable en 3D** (couleur, col, manches, coupe, impression) et **commandé en ligne** ;
2. une **option « IA dans le t-shirt »**, où l'analyse se fait sur le vêtement au lieu du cloud ;
3. une **application sociale pour coureurs** : classement, défis entre amis, équipes, plan de course généré par IA avec consignes vocales ;
4. une offre pensée pour le **Maroc** (prix en dirhams, paiement à la livraison). Aucune startup marocaine de t-shirt ECG n'est apparue dans la recherche.

L'idée n'est donc **pas nouvelle sur le matériel**. Sa nouveauté est **la combinaison** de ces quatre points et **le marché visé**. Il faut la présenter ainsi dans le rapport, et pas comme « le premier t-shirt connecté ».

## Concurrents

| Produit | Pays | Pour qui | Ce qu'il mesure | Où tourne l'IA | Prix trouvé | Statut |
|---|---|---|---|---|---|---|
| **Hexoskin** (Smart Shirt, ProShirt) | Canada | sportifs, recherche clinique | ECG 1 dérivation à 256 Hz, respiration, activité | application et cloud | boîtier 650 USD, ProShirt 249 USD, kit Pro 899 USD | vendu ; système médical autorisé par la FDA (510(k)) |
| **Chronolife Nexkin** | France | suivi médical à distance (insuffisance cardiaque) | 10 capteurs, 6 paramètres dont ECG, température, respiration, activité | algorithme dans l'application mobile | non trouvé | lancé en 2019, marquage CE ; statut actuel non vérifié |
| **Myant Skiin** | Canada | suivi cardiaque (type Holter) | ECG continu par textile | non précisé | non trouvé | essai clinique de 300 patients démarré en 2025 ; récompense CES 2025 |
| **BioSerenity CardioSkin** | France | médical | ECG 12 dérivations en continu | non précisé | non trouvé | commercialisé (selon la presse française) |
| **HealthWatch** | Israël | médical | ECG de 3 à 15 dérivations | non précisé | non trouvé | demande d'autorisation FDA mentionnée |
| **Livewell** | Turquie | santé | ECG 3 dérivations, 24 h, Bluetooth | application mobile | non trouvé | lancé en juin 2025 |
| **Sensoria** (fitness shirt) | États-Unis | sport | fréquence cardiaque et respiratoire (fibres conductrices + émetteur) | application | non trouvé | connu surtout pour ses chaussettes de course |
| **Polar Team Pro Shirt** | Finlande | équipes sportives | fréquence cardiaque, avec le capteur Polar Pro (GPS) | logiciel d'équipe Polar | non trouvé (rupture de stock sur plusieurs boutiques) | vendu |
| **Emglare** | République tchèque | santé et sport | ECG (t-shirts et brassières) | application | non trouvé | présenté par la presse |
| **SeamFit (Cornell)** | États-Unis | recherche | mouvement : 14 exercices reconnus à 93,4 % | carte électronique amovible | — | prototype universitaire |
| **Nextiles** | États-Unis | sport | biomécanique, EMG, fréquence cardiaque | non précisé | — | startup (MIT, NSF) |

## Comparaison point par point avec PulseGuard

| Fonction | Concurrents | PulseGuard |
|---|---|---|
| ECG dans le textile | **Déjà fait** par presque tous | Oui (électrodes, AD8232) |
| Température, humidité, mouvement | Chronolife, Hexoskin | Oui, selon le pack (Sport, Pro) |
| Alertes de sécurité pendant l'effort | Surtout dans les produits médicaux | Oui, avec règles personnelles et alerte à l'équipe |
| Coach IA et plan de course avec consignes vocales | Non trouvé sous cette forme | Oui (Gemini sur l'appareil ou dans le cloud) |
| Réseau social de coureurs (classement, défis, amis) | Non trouvé chez les fabricants de t-shirts | Oui |
| Personnalisation en 3D avant achat | **Non trouvé** | Oui |
| IA exécutée dans le vêtement, sans envoyer les données | Annoncé par des fournisseurs de capteurs (221e) et des prototypes ; Chronolife fait l'analyse dans l'application | Option de commande (+450 MAD) ; **pas encore réalisée dans l'application** |
| Prix | Hexoskin : environ 900 USD le kit complet | 590 à environ 1 600 MAD (de l'ordre de 60 à 160 USD) |
| Marché marocain | Aucun acteur trouvé | Oui |

## Ce que les concurrents nous apprennent

- **Le confort et l'usage régulier sont le vrai problème.** Une étude sur des patients atteints de cancer a trouvé une faible adhésion au t-shirt Chronolife à cause de difficultés techniques et pratiques. Il faut tester le port du t-shirt pendant plusieurs semaines, pas seulement la mesure.
- **Le statut médical change tout.** Les acteurs médicaux (Hexoskin, Chronolife, Skiin) passent par le marquage CE, la FDA et des essais cliniques. PulseGuard doit rester un **outil d'entraînement et de prévention**, sans promesse de diagnostic, sauf à suivre ce parcours réglementaire.
- **Les startups de vêtements connectés disparaissent souvent.** Athos (2015) n'a plus de nouvelles récentes. Le matériel coûte cher à produire, et la valeur est souvent dans le logiciel et les données.
- **La vie privée est un argument qui compte.** Les articles sur ces vêtements soulignent la question de savoir qui accède aux données. L'option « IA dans le t-shirt » répond directement à cette inquiétude.

## Recommandations pour le projet

1. **Se positionner** comme « le t-shirt de course connecté, personnalisable, avec coach IA et communauté, pour le Maroc ». Ne pas se présenter comme un dispositif médical.
2. **Mettre en avant la vie privée** : l'option IA embarquée est un vrai point de différence. Il faut la réaliser ensuite dans l'application (connexion Bluetooth au module, mode « rien vers le cloud »).
3. **Prouver la mesure** : comparer l'ECG du t-shirt à une ceinture Polar H10 sur quelques coureurs, et noter les résultats dans le rapport.
4. **Tester le prix** : les prix de la boutique sont des hypothèses. Les comparer au coût réel des composants et demander l'avis de coureurs (clubs de Rabat et Casablanca).
5. **Vérifier plus loin** avant une présentation officielle : écosystème Maroc Startups, incubateurs de l'UM6P, recherche en arabe, bases de brevets.

## Limites de ce benchmark

- Recherche faite avec un moteur de recherche web, sans base de brevets ni base de données commerciale.
- Beaucoup d'articles datent de 2019–2020 (Chronolife) ou sont des guides d'achat. Les prix et statuts marqués « non trouvé » ou « non vérifié » doivent être confirmés sur les sites des fabricants.
- Une page CES décrit un « Myant SKIIN 2 » sous une récompense datée de 2027 : information non utilisée, car incohérente.

## Sources

- Hexoskin : [prix (support)](https://support.hexoskin.com/how-much-does-hexoskin-cost), [kit Pro femme](https://hexoskin.com/products/hexoskin-prokit-women), [ProShirt](https://www.hexoskin.com/pages/hexoskin-proshirt-for-longitudinal-clinical-studies-stress-monitoring-performance-training), [autorisation FDA](https://cardiovascularbusiness.com/topics/cardiac-imaging/electrocardiography-ecg/fda-clears-new-smart-shirt-real-time-cardiopulmonary-monitoring), [prix historiques (Bikerumor)](https://bikerumor.com/hexoskin-arctic-smart-shirt-leaves-your-old-hrm-in-the-cold)
- Chronolife : [MobiHealthNews](https://www.mobihealthnews.com/news/europe/french-health-tech-company-chronolife-announces-commercial-launch-smart-t-shirt-secures), [EU-Startups](https://www.eu-startups.com/2019/12/paris-based-chronolife-raises-funding-and-launches-washable-smart-nexkin-t-shirt-that-monitors-your-health/), [thèse L. Neri 2024 (étude d'adhésion)](https://amsdottorato.unibo.it/id/eprint/11172/1/Luca_Neri_PhD_Thesis_2024.pdf), [Le Quotidien du Médecin](https://cardiologie.lequotidiendumedecin.fr/actus-medicales/esante/un-t-shirt-connecte-pour-predire-la-decompensation)
- Myant Skiin : [CES 2025](https://ces.tech/innovation-awards/2025/skiin-cardiac-monitoring-smart-garments), [essai NCT06870175](https://centerwatch.com/clinical-trials/listings/NCT06870175/smart-textile-ecg-monitoring), [étude Holter vs Skiin](https://ctv.veeva.com/study/holter-versus-skiin-garments)
- Autres t-shirts ECG : [HealthWatch](https://www.mobihealthnews.com/news/healthwatch-seeks-fda-clearance-its-12-lead-ecg-tshirt), [BioSerenity et autres (Allodocteurs)](https://www.allodocteurs.fr/se-soigner/recherche/innovation-technologique/quand-un-t-shirt-surveille-votre-coeur_22404.html), [Emglare](https://www.digitaltrends.com/outdoors/emglare-smart-clothing/), [t-shirt IA d'Imperial College (HospiMedica)](https://www.hospimedica.com/latest-news/articles/294808582/smart-t-shirt-uses-ai-to-enhance-detection-of-heart-rhythm-disorders.html), [guide 2026 des vêtements connectés (Wareable)](https://www.wareable.com/smart-clothing/best-smart-clothing), [UpbeatRun](https://upbeatrun.com/best-running-smart-shirt-with-biometric-sensors/)
- Polar : [Team Pro shirt](https://support.polar.com/en/polar-team-pro-shirt)
- Sport, recherche et IA embarquée : [SeamFit, Cornell](https://bowers.cornell.edu/news-stories/nice-flex-ai-powered-smart-clothing-logs-posture-exercises), [Nextiles (MIT)](https://entrepreneurship.mit.edu/nextiles-closes-seed-financing-to-fuel-sportswear-launch), [221e : edge AI dans le sport](https://www.221e.com/blog/wearable/inside-the-science-of-smart-sensing-edge-ai-sensor-fusion-in-precision-sports), [arXiv 2504.08500](https://arxiv.org/abs/2504.08500), [IEEE Spectrum](https://spectrum.ieee.org/smart-clothing), [Athos (Fortune, 2015)](https://dc.fortune.com/2015/11/18/athos-funding-workout-fitness/), [Aurmada](https://ascendants.in/the-ascendants/aurmada-ai-clothing-smart-fashion-wearable-tech/attachment/aurmada/)
