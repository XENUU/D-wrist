/* ==========================================================================
   D-wrist — Catalogue des morceaux
   --------------------------------------------------------------------------
   Ce fichier est chargé par une simple balise <script> dans index.html
   (pas de fetch) : le site fonctionne donc aussi en ouvrant index.html
   directement depuis ton ordinateur (file://).

   ➜ COMMENT AJOUTER UN MORCEAU
   1. Dépose la cover dans le dossier /covers
      (jpg, png ou webp — carrée de préférence, ex. 1000×1000 px).
   2. Dépose le fichier audio dans le dossier /audio
      (.mp3 recommandé pour le web car plus léger ; .wav fonctionne aussi).
   3. Copie un bloc { ... } ci-dessous, colle-le dans le tableau TRACKS
      (n'oublie pas la virgule entre deux blocs) et modifie :
        - id     : identifiant unique, en minuscules, sans espaces ni accents
                   (ex. "ghost-mode"). Il sert d'URL directe :
                   https://ton-site.github.io/#ghost-mode
        - title  : le titre affiché
        - artist : "D-wrist"
        - cover  : chemin vers l'image (ex. "covers/ghost-mode.jpg")
        - audio  : chemin vers le son  (ex. "audio/ghost-mode.mp3")
        - lyrics : paroles au format LRC entre deux backticks ` `
                   → laisse `` (vide) s'il n'y a pas encore de paroles :
                     le site affichera « Paroles bientôt disponibles ».
   4. L'ordre du tableau = l'ordre des covers dans le carrousel.

   ➜ FORMAT LRC
   Une ligne = un timestamp + le texte :   [mm:ss.xx] texte de la ligne
   Exemple :                               [01:23.45] je suis dans le noir
   - Une ligne avec un timestamp mais sans texte = pause instrumentale (♪).
   - Les balises [ti:], [ar:], [al:]... sont ignorées.
   - [offset:+200] décale toutes les paroles de 200 ms plus tôt.
   ⚠️ Dans les paroles, évite le caractère ` (backtick) et la séquence ${
      car ils ont un sens spécial dans une template string JavaScript.

   Astuce : si une cover ou un fichier audio est introuvable, le site ne
   plante pas — il affiche une cover de remplacement monochrome.
   ========================================================================== */

const TRACKS = [
  {
    id: "paie",
    title: "PAIE",
    artist: "D-wrist",
    cover: "covers/paie-d.jpg",
    audio: "audio/paie.wav?v=2",
    lyrics: `
[00:00.00]♪
[00:05.73](Bien trop de racks on me)
[00:07.41]♪
[00:13.97]Bien trop de racks on me, j'peux tout acheter j'fais pas d'économies (huh)
[00:17.34]Bien trop de tass' on me, j'te connais pas moi j'suis pas ton ami (huh)
[00:20.62]Rien que ça bave sur ma vie (huh)
[00:22.35]J'le demandais pas ton avis (huh)
[00:23.99]Tu veux feat, tiens le devis (huh)
[00:25.65]T'as cru moi j'étais gratuit ? (huh)
[00:27.39]Paie (t'as cru moi j'étais gratuit ?)
[00:29.02]Paie (t'as cru moi j'étais gratuit ?)
[00:30.66]Paie (t'as cru moi j'étais gratuit ?), paie
[00:32.76]Ta promo elle pue la triche, tes vieux sons IA nan franchement c'est triste
[00:35.76]Paie (t'as cru moi j'étais gratuit ?)
[00:37.40]Paie (t'as cru moi j'étais gratuit ?), paie
[00:39.44]Ta promo elle pue la triche, bitch
[00:41.17]Moi ma go c'est pas une treesh, bitch
[00:42.87]Nan c'est une baddie tah Miami Beach
[00:44.49]J'm'envole à Bali gros t'es dans ton Heetch
[00:46.18]J'encaisse les diamonds (hein)
[00:47.44]Et les dents incrustées d'diamonds (hein)
[00:49.09]Le blicky équipé full mods (hein)
[00:50.65]Retour au lobby, change de mode gros (hein)
[00:52.78]Et j'ai pas d'temps à perdre avec des fakes bitchies
[00:55.29]J'm'allume un double cheese, j'm'allume une tour de Pise
[00:57.79]J'récupère le trophée, et j'm'en vais take a piss
[01:00.26]Mon nom sur toutes les listes, mon nom dans toutes les soirées comme si j'étais ministre
[01:04.85]Bitch
[01:07.30]Bien trop de racks on me, j'peux tout acheter j'fais pas d'économies (huh)
[01:10.67]Bien trop de tass' on me, j'te connais pas moi j'suis pas ton ami (huh)
[01:14.00]Rien que ça bave sur ma vie (huh)
[01:15.71]J'le demandais pas ton avis (huh)
[01:17.38]Tu veux feat, tiens le devis (huh)
[01:19.01]T'as cru moi j'étais gratuit ? (huh)
[01:20.75]Paie (t'as cru moi j'étais gratuit ?)
[01:22.35]Paie (t'as cru moi j'étais gratuit ?)
[01:24.04]Paie (t'as cru moi j'étais gratuit ?), paie
[01:26.10]Ta promo elle pue la triche, tes vieux sons IA nan franchement c'est triste
[01:29.02]Paie (t'as cru moi j'étais gratuit ?)
[01:30.69]Paie (t'as cru moi j'étais gratuit ?), paie
`
  },
  {
    id: "body-noir",
    title: "Body Noir",
    artist: "D-wrist",
    cover: "covers/body-noir.jpg?v=2",
    audio: "audio/body-noir.wav",
    lyrics: `
[00:00.00]♪
[00:29.50](body noir, body noir)
[00:32.14](j'arrive en body noir)
[00:33.95]J'arrive en body noir, j'arrive expensive comme une Audemars
[00:37.70]J'arrive en outfit all black, pourtant tema j'brille dans le noir
[00:41.81]J'arrive en diamant, tema les bagues, les bijoux de diamants
[00:45.49]Lumière des flash font briller mes dents comme millions de diamants
[00:49.11]J'me rappelle même plus quand j'avais mal, quand j'avais la dalle hein
[00:52.93]J'me rappelle de toi, j'me rappelle quand j'avais le cœur pâle hein
[00:56.60]Maman, regarde-moi, j'suis tout en haut j'brille comme une étoile hein
[01:00.82]Combien rêveraient d'une passe
[01:02.65]Combien rêveraient d'un big aussi gros, gros il prend trois places
[01:07.25]J'arrive en -
[01:08.57]J'crois qu'elle me plait j'suis in love
[01:10.40]Il m'faut la bague la plus -
[01:14.59](Elle demande) Elle demande pourquoi ?
[01:16.44]J'suis si entêté, ouais pourquoi ?
[01:17.83]J'envoie l'album, j'finis dans tes "Pour toi"
[01:20.13]Pour moi c'est fini, le game j'l'ai mangé, j'm'essuie la bouche j'laisse un pourboire
[01:23.77]Essaie d'me tester juste pour voir
[01:25.57]Essaie d'me tester juste pour voir
[01:29.39]J'arrive en body noir, j'arrive expensive comme une Audemars
[01:32.91]J'arrive en outfit all black, pourtant tema j'brille dans le noir
[01:37.21]J'arrive en diamant, tema les bagues, les bijoux de diamants
[01:40.89]Lumière des flash font briller mes dents comme millions de diamants
[01:44.07]J'arrive en body noir, j'arrive expensive comme une Audemars
[01:47.75]J'arrive en outfit all black, pourtant tema j'brille dans le noir (shine)
[01:52.00]J'arrive en diamant, tema les bagues, les bijoux de diamants (diamants)
[01:55.68]Lumière des flash font briller mes dents comme millions de diamants
`
  },
  {
    id: "lucia",
    title: "LUCIA",
    artist: "D-wrist",
    mood: "vice",
    cover: "covers/lucia.jpg?v=2",
    audio: "audio/lucia.wav",
    lyrics: `
[00:00.00]♪
[00:24.50]Huh, huh, yah (cash cash)
[00:26.83]Cash, tema la pile de cash
[00:29.38]Tema les jeans, les diams, c'est fashion, c'est l'genre de sapes qui fache (fache)
[00:32.60]C'est l'genre de flow qu'tu vois que on stage avec des lights et des basses
[00:36.06]C'est l'genre de gow qu'tu vois que aux states, mon gars faut poser les bases (les basics)
[00:40.31]Huh, toi ta bitch elle est trop basic (Ha)
[00:42.73]Et ton flow il manque d'esthétique (Ha)
[00:44.35]Ma bitch sous gilet tactique (Ha)
[00:46.03]Ha (Ha) Huh (Huh)
[00:47.78]On dirait GTA, huh
[00:49.46]Ma gow c'est Lucia
[00:50.72]Ta bitch est fake gros ça pue l'IA
[00:53.20]♪
[00:55.64]On dirait GTA
[00:57.63]Ça tire à balles réelles, dans l'dos, gros moi c'est pas ma DA
[01:01.10]Huh (huh)
[01:02.24]Et toi tu viens shame qui ? (bitch)
[01:03.50]Sale conne toi tu viens shame qui ?
[01:04.87]T'as rien pour toi et tu crois t'es une baddie
[01:06.47]La peau sur les os, ouais y'a rien chez toi d'shaky (ha)
[01:08.85]Et encore j'suis un chic type (bitch, huh)
[01:10.68]Tu crois t'es artistique (huh)
[01:12.23]T'es juste une meuf qui s'pique (huh)
[01:13.92]Tu crois t'es la miss type (huh)
[01:15.57]T'es juste une meuf toxique (huh)
[01:17.74]♪
[01:22.19]Maintenant j'ai ma Lucia
[01:23.62]Cash, tema la pile de cash
[01:26.01]Tema les jeans, les diams, c'est fashion, c'est l'genre de sapes qui fache (fache)
[01:29.37]C'est l'genre de flow qu'tu vois que on stage avec des lights et des basses
[01:32.69]C'est l'genre de gow qu'tu vois que aux states, mon gars faut poser les bases (les basics)
[01:36.92]Cash, tema la pile de cash
[01:39.36]Tema les jeans, les diams, c'est fashion, c'est l'genre de sapes qui fache (fache)
[01:42.73]C'est l'genre de flow qu'tu vois que on stage avec des lights et des basses
[01:46.07]C'est l'genre de gow qu'tu vois que aux states, mon gars faut poser les bases (les basics)
[01:51.10](Huh, ma gow c'est Lucia)
[01:54.47]♪
`
  },
  {
    id: "i-hate-being-in-love",
    title: "I HATE BEING IN LOVE",
    artist: "D-wrist",
    mood: "lipstick", // ambiance du lecteur : "lipstick", "stage" ou "vice" (sans = gris)
    cover: "covers/i-hate-being-in-love.jpg?v=2",
    audio: "audio/i-hate-being-in-love.wav",
    lyrics: `
[00:03.46](Huh, huh, huh yah)
[00:15.46](I hate being in love)
[00:19.18](I hate being in lo-ove)
[00:22.48](I hate being in love)
[00:28.81]Huh, huh, huh, yah
[00:32.32]Huh, huh, huh, yah
[00:36.08]Elle est marrante, elle grow on me
[00:37.83]Elle veut qu'on s'batte, elle est too horny
[00:39.76]J'suis son Clyde et c'est ma Bonnie, huh yah
[00:43.25]Huh, I hate being in love huh
[00:46.66]Huh, I hate being in love
[00:48.93]I hate being in love, I hate being in love huh (I hate being in love)
[00:54.23]I hate being in love huh
[00:56.35]Too many, too many guap que j'compte plus on me, j'regarde plus l'bank account
[00:59.87]Ta chérie elle grow on me, c'est plus ton amie, c'est plutôt ma main account
[01:03.32]Comment ça t'as pas les thunes ? T'as pas les racks ? T'as pas le cash en pounds ?
[01:06.90]Faut toujours viser la lune pour trouver sa place, moi j'me vois number 1
[01:10.18]Ma bitch, ma bitch (huh)
[01:12.18]Tous ces envieux voient les pics
[01:13.96]Tous ces envieux voient les pics
[01:15.27]Mais y'a que moi que ma baby elle kiss (bitch)
[01:17.53]Que moi qui goûte à ses lips (lips)
[01:19.24]Noir sur mes lèvres c'est son lipstick
[01:21.01]Noir dans son cœur c'est le risque
[01:22.82]J'me suis perdu dans son lipstick
[01:25.23]♪
[01:31.41](I hate being in love, I hate being in love huh)
[01:35.18]♪
[01:36.73](I hate being in love, I hate it)
[01:39.61]Huh, I hate being in love huh
[01:43.15]Huh, I hate being in love
[01:45.49]I hate being in love, I hate being in love huh (I hate being in love)
[01:50.77]I hate being in love huh
[01:52.82]Too many, too many guap que j'compte plus on me, j'regarde plus l'bank account
[01:56.36]Ta chérie elle grow on me, c'est plus ton amie, c'est plutôt ma main account
[01:59.87]Comment ça t'as pas les thunes ? T'as pas les racks ? T'as pas le cash en pounds ?
[02:03.40]Faut toujours viser la lune pour trouver sa place, moi j'me vois number 1
[02:06.92](Huh, huh)
[02:09.55](Moi j'me vois number 1, huh)
[02:13.66](Ma bitch, ma bitch)
[02:17.24](I hate being in love, I hate being in love, huh)
`
  },
  {
    id: "stage",
    title: "Stage",
    artist: "D-wrist",
    mood: "stage",
    cover: "covers/stage.jpg",
    audio: "audio/stage.wav",
    lyrics: `
[00:16.80](Hein)
[00:21.76](Hein, hein)
[00:23.82]J'walk on the stage sur ta bitch qui... (Hein)
[00:26.40](Hein, hein)
[00:29.02]J'walk on the stage sur ta bitch qui crie
[00:31.08]Diamonds on me vas-y guess le prix
[00:32.87]J'ai pas gagné le trophée j'l'ai juste prix (hein)
[00:35.79]Masque au visage parce que mon coeur est juste gris (hein)
[00:39.23]Lui j'l'ai dans l'viseur parce que si il trahis on grrr
[00:41.61]J'a-
[00:42.29]J'a- j'arrive en (j'arrive en hein)
[00:43.81]J'arrive en big body
[00:45.99]100k en cash on me, j'm'allume un Kid Cudi
[00:48.61]J'ai la rage j'crois en moi depuis petit
[00:50.21]Démarrage 100k par mois c'est pas petit
[00:52.04]2k24, 17teudy, j'é- j'écoute J9ueve comme si c'est mon g (my g)
[00:55.94](Hein)
[00:56.86]J'perd pas le nord
[00:58.16]J'encaisse la nuit quand je dors
[00:59.85]J'trie les amis quand je sors (hein)
[01:01.54]Parce que pour une gadji ça peut t'tourner le dos (j'tourn-)
[01:04.05]J'troune pas ma veste sur mon bro (shoot)
[01:05.88]Shoot on a visé sa peau (shoot)
[01:07.61]Shoot et ça m'prends en photo (shoot)
[01:12.33](Hein)
[01:16.40](Hein)
[01:17.76]H&H hein
[01:21.24]H&h hein
[01:22.83]Heaven & Hell
`
  },
  {
    id: "babygirl",
    title: "Babygirl",
    artist: "D-wrist",
    cover: "covers/babygirl.jpg",
    audio: "audio/babygirl.wav",
    lyrics: `
[00:15.24](Yah)
[00:18.65](Yah)
[00:19.69](C'est ma baby on fait la paire)
[00:22.68](J'arrive en big body, en gros fer)
[00:24.26](C'est ma babygirl)
[00:25.94]C'est ma baby on fait la paire
[00:27.48]J'arrive en big body, en gros fer
[00:29.18]J'ai le calibre pour les faire taire (j'ai-j'ai)
[00:30.39]J'ai l'extendo pour les affaires (huh)
[00:32.76]J'ai pas finis (finis)
[00:33.56]Compter les fakes et les traitres j'ai pas finis (finis)
[00:35.05]Si tu nous la met on te fais, on te finis, on pah (pah)
[00:37.19]C'est un adieu infini
[00:38.30]Bitch (bitch)
[00:39.51]Tema le wrist
[00:40.73]Tout en diamand j'ai les keys
[00:42.64]Elle veut les kids (kids)
[00:43.86]Moi j'veux les racks à EsDeeKid
[00:45.78]Les paires à Lonely
[00:48.05]Il m'faut le liquide (-quide)
[00:49.36]Killcam et c'est moi le kill (kill)
[00:51.51]Et j'me rappelle (quand j'avais rien dans les-)
[00:53.09]Quand j'avais rien dans les poches
[00:54.69]Aujourd'hui c'est moi le boss (boss)
[00:56.28]Aujourd'hui c'est moi j'encaisse le cash quand ma chérie elle met le gloss (gloss)
[00:59.42]Verre de wine j'remplis son glass
[01:01.04]D-wrist le matin il bosse
[01:02.68]Puis j'm'endors avec une liasse (cash)
[01:05.11]Cache, bébé dis moi c'que tu cache
[01:07.91]Dis moi, est ce que tout est vrai
[01:09.04]Dis moi si ton coeur est prêt à la casse
[01:11.23]Pour elle j'sors le classe A
[01:12.83]Pour elle j'fais le cash (pour elle j'fais le cash)
[01:19.01](Bébé dis moi c'que tu cache)
[01:22.29](D-wrist le matin il bosse)
[01:25.46](Puis j'm'endors avec une liasse)
[01:29.95]C'est ma baby on fait la paire
[01:31.47]J'arrive en big body, en gros fer
[01:33.30]J'ai le calibre pour les faire taire (j'ai-j'ai)
[01:34.51]J'ai l'extendo pour les affaires (huh)
[01:36.79]J'ai pas finis (finis)
[01:37.53]Compter les fakes et les traitres j'ai pas finis (finis)
[01:39.04]Si tu nous la met on te fais, on te finis, on pah (pah)
[01:41.24]C'est un adieu infini
[01:42.28]Bitch (bitch)
[01:43.47]Tema le wrist
[01:44.62]Tout en diamand j'ai les keys
[01:46.57]Elle veut les kids (kids)
[01:47.83]Moi j'veux les racks à EsDeeKid
[01:49.79]Les paires à Lonely
[01:52.11]Il m'faut le liquide (-quide)
[01:53.49]Killcam et c'est moi le kill (kill)
[01:55.74]Des fakes et des traitres j'en ai connu
[01:57.45]Te coupent la main pour une commu (commu)
[01:59.10]Te considèrent en inconnu (inconnu)
[02:00.67]Alors que ils t'appelaient "frère" (frère)
[02:02.62]Il m'appelait frère
[02:04.29]Sont tous des fakes, pour eux je déballe et j'dégaine le fer
[02:06.94]Maintenant j'débarque en big body tout blanc
[02:09.41]Big racks c'est troublant
[02:11.07]Big chains en diamant
[02:12.28]Askip ta bitch veut un amant
[02:16.98](Yah, Yah)
[02:19.39]C'est ma babygirl
[02:22.56](C'est ma babygirl)
[02:24.36](Des fakes et des traitres j'en ai connu)
[02:27.48](J'arrive en big body en gros fer)
[02:32.33](C'est ma babygirl)
`
  },
  {
    id: "2024",
    title: "2024",
    artist: "D-wrist",
    cover: "covers/2024.jpg",
    audio: "audio/2024.wav",
    lyrics: `
[00:14.51](Huh, huh)
[00:17.88](Huh, huh)
[00:19.34](Ma bitch elle est-)
[00:21.37](Huh, huh)
[00:23.34](J'ai triché j'encaisse le bag-)
[00:25.15](Huh)
[00:27.50]J'ai triché j'encaisse le bag, même quand je dors
[00:30.98]Ma bitch elle a kiffé le bag, Christian Dior
[00:34.63]Elle veut qu'on s'en sorte, elle veut qu'on s'isole, qu'on fuck (huh, yah)
[00:40.41]J'veux le train de vie de Guy2 de (2)
[00:43.20]En 2k24 (quatre)
[00:44.64]Un fake et moi je l'écarte
[00:45.88]Lis mon destin, j'ai mélangé les cartes bitch (cartes)
[00:48.23]C'est moi je créer l'écart
[00:49.35]Sinon comment tu veux gagner (huh)
[00:51.43]Comment tu veux faire (huh, huh, yah)
[00:55.22]Ma bitch, ma bitch
[00:56.87]Black lipstick sinon c'est pas ma bitch (bitch huh)
[00:58.49]Elle c'est une OG s'en fou qu'je sois rich (huh)
[01:01.93]Emoji peach (peach)
[01:03.24]Bad bitch j'l'emmène à Beijing (Beijing)
[01:04.92]J'suis déjà au bout de la piste (piste)
[01:06.59]Bitch on t'pisse dessus (huh)
[01:08.26]Si tu crois qu'on est pas au dessus (huh)
[01:09.96]Allongé là j'ai la vue (allongé là j'ai la vue)
[01:11.22]Sur toute la ville la main sur son cavu (sur toute la ville la main sur son cavu)
[01:16.04]Et moi j'ai jamais trahis hein
[01:17.74]Ça te coupe la main pour un rien
[01:22.22](Huh, huh)
[01:25.64](Huh, huh)
[01:29.60](Et moi j'ai jamais trahis hein)
[01:31.22](Ça te coupe la main pour un rien)
[01:35.70]J'veux le train de vie de Guy2 de (2)
[01:37.41]En 2k24 (quatre)
[01:38.74]Un fake et moi je l'écarte
[01:40.01]Lis mon destin, j'ai mélangé les cartes bitch (cartes)
[01:42.39]C'est moi je créer l'écart
[01:43.38]Sinon comment tu veux gagner (huh)
[01:45.43]Comment tu veux faire (huh, huh, yah)
`
  },
  {
    id: "maggie",
    title: "Maggie",
    artist: "D-wrist",
    cover: "covers/maggie.jpg",
    audio: "audio/maggie.wav",
    lyrics: `
`
  },
  {
    id: "jumpshot",
    title: "JUMP$000T",
    artist: "D-wrist",
    cover: "covers/jumpshot.jpg",
    audio: "audio/jumpshot.wav",
    lyrics: `
`
  }

  /* ---- MODÈLE À COPIER-COLLER (retire les deux lignes de tirets) ------
  ,{
    id: "mon-morceau",
    title: "Mon Morceau",
    artist: "D-wrist",
    cover: "covers/mon-morceau.jpg",
    audio: "audio/mon-morceau.mp3",
    lyrics: `
[00:00.00]
[00:05.00]Première ligne
[00:08.50]Deuxième ligne
`
  }
  ------------------------------------------------------------------------ */
];
