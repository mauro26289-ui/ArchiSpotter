/* Historia y patrimonio: themed walking routes. Each stop names a monument the app already has in that
   city (any of its names), so tapping it opens the full monument page. `walk` is how to get there from
   the previous stop; `at` is [lat, lon]. Themes: unesco, romans, greeks, celts, vikings, medieval.
   Distance is worked out from the stops; scripts/audit-preview.mjs checks every route. */
window.ArchiSpotterRouteData = [
  {
    id: 'roma-antigua',
    themes: ['romans', 'unesco'],
    country: 'it',
    city: 'Roma',
    title: ['Roma antigua', 'Ancient Rome', 'Roma antica'],
    summary: [
      'Del Coliseo al Panteón, por el corazón del Imperio.',
      'From the Colosseum to the Pantheon, through the heart of the Empire.',
      'Dal Colosseo al Pantheon, nel cuore dell’Impero.'
    ],
    intro: [
      'Un recorrido a pie por los lugares donde Roma nació, gobernó y se divirtió: la colina de Rómulo, el foro de la República, los palacios de los emperadores, el gran circo de las carreras y el templo mejor conservado de la Antigüedad. Todo el centro histórico de Roma es Patrimonio de la Humanidad de la UNESCO.',
      'A walk through the places where Rome was born, ruled and enjoyed itself: Romulus’ hill, the Forum of the Republic, the emperors’ palaces, the great racing circus and the best-preserved temple of antiquity. The whole historic centre of Rome is a UNESCO World Heritage Site.',
      'Una passeggiata nei luoghi dove Roma nacque, governò e si divertì: il colle di Romolo, il Foro della Repubblica, i palazzi degli imperatori, il grande circo delle corse e il tempio meglio conservato dell’antichità. Tutto il centro storico di Roma è Patrimonio dell’Umanità UNESCO.'
    ],
    time: ['4 a 6 horas con visitas', '4 to 6 hours with visits', 'Da 4 a 6 ore con le visite'],
    tip: [
      'Una sola entrada sirve para el Coliseo, el Foro Romano y el Palatino: conviene reservarla en línea. El Panteón también requiere entrada. Llevá agua y calzado cómodo: hay subidas y piso de piedra.',
      'A single ticket covers the Colosseum, the Roman Forum and the Palatine: book it online. The Pantheon also needs a ticket. Bring water and comfortable shoes: there are slopes and stone paving.',
      'Un unico biglietto vale per Colosseo, Foro Romano e Palatino: conviene prenotarlo online. Anche il Pantheon richiede un biglietto. Porta acqua e scarpe comode: ci sono salite e pavimentazione in pietra.'
    ],
    stops: [
      {monument: 'Coliseo', at: [41.89021, 12.49223], walk: [
        'Empezá frente al Coliseo, a la salida de la estación de metro Colosseo (línea B).',
        'Start in front of the Colosseum, by the exit of Colosseo metro station (line B).',
        'Comincia davanti al Colosseo, all’uscita della stazione della metro Colosseo (linea B).']},
      {monument: 'Arco de Constantino', at: [41.8898, 12.4906], walk: [
        'Unos 2 minutos al suroeste del Coliseo, al comienzo de la Via di San Gregorio.',
        'About 2 minutes south-west of the Colosseum, where Via di San Gregorio begins.',
        'Circa 2 minuti a sud-ovest del Colosseo, all’inizio di via di San Gregorio.']},
      {monument: 'Foro Romano', at: [41.8925, 12.4853], walk: [
        'Unos 5 minutos. Entrá por la Via Sacra, pasando bajo el Arco de Tito, y bajá hacia el valle del Foro.',
        'About 5 minutes. Enter along the Via Sacra, passing under the Arch of Titus, and walk down into the Forum valley.',
        'Circa 5 minuti. Entra dalla Via Sacra, passando sotto l’Arco di Tito, e scendi nella valle del Foro.']},
      {monument: 'Monte Palatino', at: [41.8893, 12.4875], walk: [
        'Unos 10 minutos de subida desde el Foro, por las escaleras de los jardines Farnese.',
        'About a 10-minute climb from the Forum, up the steps of the Farnese Gardens.',
        'Circa 10 minuti di salita dal Foro, per le scale degli Orti Farnesiani.']},
      {monument: 'Circo Máximo', at: [41.8861, 12.4851], walk: [
        'Asomate primero a la terraza del palacio de Domiciano para verlo desde arriba. Después salí por Via di San Gregorio y bordeá la colina: unos 15 minutos.',
        'First look out from the terrace of Domitian’s palace to see it from above. Then leave by Via di San Gregorio and walk round the hill: about 15 minutes.',
        'Affacciati prima dalla terrazza del palazzo di Domiziano per vederlo dall’alto. Poi esci da via di San Gregorio e costeggia il colle: circa 15 minuti.']},
      {monument: 'Teatro de Marcelo', at: [41.8919, 12.4797], walk: [
        'Unos 15 minutos por Via dei Cerchi y Via della Greca. En el camino pasás por Santa María in Cosmedin y la Boca de la Verdad.',
        'About 15 minutes along Via dei Cerchi and Via della Greca. On the way you pass Santa Maria in Cosmedin and the Mouth of Truth.',
        'Circa 15 minuti per via dei Cerchi e via della Greca. Lungo la strada passi davanti a Santa Maria in Cosmedin e alla Bocca della Verità.']},
      {monument: 'Panteón de Agripa', at: [41.8986, 12.4769], walk: [
        'Unos 15 minutos por el antiguo Gueto judío y Largo di Torre Argentina, la plaza de templos republicanos donde fue asesinado Julio César.',
        'About 15 minutes through the old Jewish Ghetto and Largo di Torre Argentina, the square of Republican temples where Julius Caesar was murdered.',
        'Circa 15 minuti attraverso l’antico Ghetto ebraico e Largo di Torre Argentina, la piazza dei templi repubblicani dove fu ucciso Giulio Cesare.']}
    ]
  },
  {
    id: 'atenas-clasica',
    themes: ['greeks', 'unesco'],
    country: 'gr',
    city: 'Atenas',
    title: ['Atenas clásica', 'Classical Athens', 'Atene classica'],
    summary: [
      'De los templos de la Acrópolis a la plaza donde nació la democracia.',
      'From the temples of the Acropolis to the square where democracy was born.',
      'Dai templi dell’Acropoli alla piazza dove nacque la democrazia.'
    ],
    intro: [
      'Un recorrido a pie alrededor y sobre la Acrópolis: el templo más grande de Grecia, el teatro donde nació la tragedia, el Partenón y la plaza donde Sócrates conversaba con los atenienses. Termina en el barrio de Monastiraki, entre restos romanos y el mercado de pulgas. La Acrópolis es Patrimonio de la Humanidad de la UNESCO.',
      'A walk around and up the Acropolis: the largest temple in Greece, the theatre where tragedy was born, the Parthenon and the square where Socrates talked with the Athenians. It ends in the Monastiraki district, among Roman remains and the flea market. The Acropolis is a UNESCO World Heritage Site.',
      'Una passeggiata intorno e sopra l’Acropoli: il tempio più grande della Grecia, il teatro dove nacque la tragedia, il Partenone e la piazza dove Socrate conversava con gli Ateniesi. Finisce nel quartiere di Monastiraki, tra resti romani e il mercato delle pulci. L’Acropoli è Patrimonio dell’Umanità UNESCO.'
    ],
    time: ['4 a 5 horas con visitas', '4 to 5 hours with visits', 'Da 4 a 5 ore con le visite'],
    tip: [
      'Hay una entrada combinada que incluye la Acrópolis, el templo de Zeus Olímpico, el Ágora antigua, el Ágora romana y la Biblioteca de Adriano. La Acrópolis se visita con horario reservado: conviene ir temprano, sobre todo en verano. El mármol resbala: llevá calzado con buena suela, agua y sombrero.',
      'A combined ticket covers the Acropolis, the Temple of Olympian Zeus, the Ancient Agora, the Roman Agora and Hadrian’s Library. The Acropolis is visited at a booked time: go early, especially in summer. The marble is slippery: wear shoes with good grip and bring water and a hat.',
      'Un biglietto cumulativo comprende l’Acropoli, il tempio di Zeus Olimpio, l’Agorà antica, l’Agorà romana e la Biblioteca di Adriano. L’Acropoli si visita con orario prenotato: conviene andare presto, soprattutto d’estate. Il marmo è scivoloso: porta scarpe con buona suola, acqua e cappello.'
    ],
    stops: [
      {monument: 'Templo de Zeus Olímpico', at: [37.9693, 23.7331], walk: [
        'Empezá en el templo de Zeus Olímpico, a unos 5 minutos de la estación de metro Akrópoli o de la plaza Sintagma.',
        'Start at the Temple of Olympian Zeus, about 5 minutes from Akropoli metro station or Syntagma Square.',
        'Comincia dal tempio di Zeus Olimpio, a circa 5 minuti dalla stazione della metro Akropoli o da piazza Syntagma.']},
      {monument: 'Arco de Adriano', at: [37.9702, 23.7322], walk: [
        'A 2 minutos, junto a la entrada del templo, sobre la avenida Amalías.',
        '2 minutes away, beside the temple entrance, on Amalias Avenue.',
        'A 2 minuti, accanto all’ingresso del tempio, sul viale Amalias.']},
      {monument: 'Teatro de Dioniso', at: [37.9703, 23.7278], walk: [
        'Unos 7 minutos por la calle peatonal Dionysíou Areopagítou hasta la entrada sur de la Acrópolis.',
        'About 7 minutes along pedestrian Dionysiou Areopagitou Street to the southern entrance of the Acropolis.',
        'Circa 7 minuti lungo la via pedonale Dionysiou Areopagitou fino all’ingresso sud dell’Acropoli.']},
      {monument: 'Odeón de Herodes Ático', at: [37.9708, 23.7246], walk: [
        'Unos 10 minutos subiendo por el sendero de la ladera sur. El odeón se ve desde arriba: solo se entra en los conciertos de verano.',
        'About 10 minutes up the path along the southern slope. The odeon is seen from above: you can only go in for the summer concerts.',
        'Circa 10 minuti salendo per il sentiero del pendio sud. L’odeon si vede dall’alto: si entra solo per i concerti estivi.']},
      {monument: 'Partenón', at: [37.9715, 23.7267], walk: [
        'Seguí subiendo y entrá a la cima por los Propileos, la gran puerta de mármol: unos 10 minutos.',
        'Keep climbing and enter the summit through the Propylaea, the great marble gateway: about 10 minutes.',
        'Continua a salire ed entra in cima dai Propilei, la grande porta di marmo: circa 10 minuti.']},
      {monument: 'Erecteión', at: [37.972, 23.7265], walk: [
        'A pocos pasos, del lado norte de la meseta, con su pórtico de las Cariátides.',
        'A few steps away, on the northern side of the summit, with its Porch of the Caryatids.',
        'A pochi passi, sul lato nord della spianata, con la sua loggia delle Cariatidi.']},
      {monument: 'Ágora antigua', at: [37.975, 23.7223], walk: [
        'Unos 15 minutos de bajada: salí por los Propileos, pasá junto a la roca del Areópago y seguí el sendero hasta la entrada del ágora.',
        'About 15 minutes downhill: leave through the Propylaea, pass the rock of the Areopagus and follow the path to the Agora entrance.',
        'Circa 15 minuti in discesa: esci dai Propilei, passa accanto alla roccia dell’Areopago e segui il sentiero fino all’ingresso dell’agorà.']},
      {monument: 'Torre de los Vientos', at: [37.9743, 23.7267], walk: [
        'Unos 8 minutos por la calle Polygnótou, entre tabernas, hasta el ágora romana.',
        'About 8 minutes along Polygnotou Street, past tavernas, to the Roman Agora.',
        'Circa 8 minuti per via Polygnotou, tra taverne, fino all’agorà romana.']},
      {monument: 'Biblioteca de Adriano', at: [37.9757, 23.7259], walk: [
        'A 3 minutos por la calle Áreos. El recorrido termina en la plaza de Monastiraki, con metro y el mercado de pulgas.',
        '3 minutes along Areos Street. The walk ends in Monastiraki Square, with the metro and the flea market.',
        'A 3 minuti per via Areos. Il percorso finisce in piazza Monastiraki, con la metro e il mercato delle pulci.']}
    ]
  }
];
