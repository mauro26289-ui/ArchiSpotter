window.ArchiSpotterData = window.ArchiSpotterData || {};
window.ArchiSpotterData.countryNames = {
        it:['Italia','Italy','Italia'], es:['España','Spain','Spagna'],
        fr:['Francia','France','Francia'], gr:['Grecia','Greece','Grecia'],
        gb:['Reino Unido','United Kingdom','Regno Unito'], de:['Alemania','Germany','Germania'],
        pt:['Portugal','Portugal','Portogallo'], ch:['Suiza','Switzerland','Svizzera'], ar:['Argentina','Argentina','Argentina']
      };
// A short introduction for each country, shown under its photo (es, en, it).
window.ArchiSpotterData.countryIntros = {
  it: ['Del Foro Romano a las cúpulas del Renacimiento, Italia guarda casi tres mil años de arquitectura en pocas horas de tren. Roma, Florencia, Milán y Siracusa cuentan esa historia de punta a punta.',
       'From the Roman Forum to the domes of the Renaissance, Italy holds almost three thousand years of architecture a few train hours apart. Rome, Florence, Milan and Syracuse tell that story from end to end.',
       'Dal Foro Romano alle cupole del Rinascimento, l\'Italia custodisce quasi tremila anni di architettura a poche ore di treno. Roma, Firenze, Milano e Siracusa raccontano questa storia da un capo all\'altro.'],
  es: ['Romanos, musulmanes y cristianos dejaron su huella en España, y después llegaron Gaudí y el modernismo. De la Alhambra de Granada a la Sagrada Familia, cada ciudad mezcla épocas a su manera.',
       'Romans, Muslims and Christians all left their mark on Spain, and then came Gaudí and Modernisme. From the Alhambra in Granada to the Sagrada Família, each city blends the ages in its own way.',
       'Romani, musulmani e cristiani hanno lasciato la loro impronta in Spagna, poi sono arrivati Gaudí e il modernismo. Dall\'Alhambra di Granada alla Sagrada Família, ogni città mescola le epoche a modo suo.'],
  fr: ['Francia inventó el gótico y llevó el palacio barroco a su máxima escala en Versalles. París suma siglos de catedrales, bulevares y museos que se recorren a pie.',
       'France invented the Gothic and took the Baroque palace to its grandest scale at Versailles. Paris adds centuries of cathedrals, boulevards and museums you can explore on foot.',
       'La Francia ha inventato il gotico e ha portato il palazzo barocco alla sua scala più grande a Versailles. Parigi aggiunge secoli di cattedrali, boulevard e musei da girare a piedi.'],
  gr: ['En Grecia nacieron los órdenes clásicos que el mundo copió durante siglos. La Acrópolis de Atenas y el santuario de Delfos muestran ese origen sobre colinas que miran al mar y a las montañas.',
       'Greece gave birth to the classical orders the world copied for centuries. The Acropolis of Athens and the sanctuary of Delphi show where it began, on hills that look over sea and mountains.',
       'In Grecia sono nati gli ordini classici che il mondo ha copiato per secoli. L\'Acropoli di Atene e il santuario di Delfi mostrano quell\'origine, su colline affacciate sul mare e sui monti.'],
  gb: ['En el Reino Unido conviven abadías medievales, termas romanas y la arquitectura de la era victoriana. Londres y Bath muestran cómo una ciudad puede crecer durante dos mil años sin borrar su pasado.',
       'In the United Kingdom, medieval abbeys, Roman baths and Victorian architecture stand side by side. London and Bath show how a city can grow for two thousand years without erasing its past.',
       'Nel Regno Unito convivono abbazie medievali, terme romane e architettura vittoriana. Londra e Bath mostrano come una città possa crescere per duemila anni senza cancellare il suo passato.'],
  de: ['Alemania pasa del gótico de la catedral de Colonia a la historia reciente de Berlín, una ciudad reconstruida y reinventada después de la guerra y de la caída del Muro.',
       'Germany goes from the Gothic of Cologne Cathedral to the recent history of Berlin, a city rebuilt and reinvented after the war and the fall of the Wall.',
       'La Germania passa dal gotico del duomo di Colonia alla storia recente di Berlino, una città ricostruita e reinventata dopo la guerra e la caduta del Muro.'],
  pt: ['Portugal mira al Atlántico: de ahí salieron sus navegantes y de ahí vienen el estilo manuelino y los azulejos. Lisboa y Oporto se recorren entre colinas, tranvías y miradores sobre el río.',
       'Portugal faces the Atlantic: its navigators sailed from there, and from there come the Manueline style and the azulejo tiles. Lisbon and Porto are explored among hills, trams and viewpoints over the river.',
       'Il Portogallo guarda all\'Atlantico: da lì partirono i suoi navigatori e da lì vengono lo stile manuelino e gli azulejos. Lisbona e Porto si girano tra colline, tram e belvedere sul fiume.'],
  ch: ['Suiza combina lagos, montañas y castillos de cuento. A orillas del lago Lemán, Veytaux guarda el castillo de Chillon, uno de los más visitados del país, y a su lado Montreux suma hoteles de la Belle Époque, jazz y la estatua de Freddie Mercury.',
       'Switzerland combines lakes, mountains and fairy-tale castles. On the shore of Lake Geneva, Veytaux is home to Chillon Castle, one of the most visited in the country, while neighbouring Montreux adds Belle Époque hotels, jazz and the Freddie Mercury statue.',
       'La Svizzera unisce laghi, montagne e castelli da fiaba. Sulle rive del lago Lemano, Veytaux custodisce il castello di Chillon, uno dei più visitati del paese, e accanto Montreux aggiunge alberghi Belle Époque, jazz e la statua di Freddie Mercury.'],
  ar: ['Buenos Aires creció con la inmigración europea y lo muestra en sus fachadas: palacios de estilo francés, teatros de ópera y barrios con identidad propia, del Teatro Colón al Puente de la Mujer.',
       'Buenos Aires grew with European immigration and it shows in its façades: French-style palaces, opera houses and neighbourhoods with a character of their own, from the Teatro Colón to the Puente de la Mujer.',
       'Buenos Aires è cresciuta con l\'immigrazione europea e lo mostra nelle sue facciate: palazzi in stile francese, teatri d\'opera e quartieri con un\'identità propria, dal Teatro Colón al Puente de la Mujer.'],
  cz: ['Praga salió casi intacta de las guerras del siglo XX, y por eso conserva en pocas cuadras el gótico, el barroco y el art nouveau, con el castillo y el puente de Carlos sobre el Moldava.',
       'Prague came through the wars of the 20th century almost intact, so a few blocks hold Gothic, Baroque and Art Nouveau, with the castle and Charles Bridge over the Vltava.',
       'Praga è uscita quasi intatta dalle guerre del Novecento e per questo conserva in pochi isolati il gotico, il barocco e l\'art nouveau, con il castello e il ponte Carlo sulla Moldava.'],
  hu: ['Budapest nació de la unión de Buda y Pest a orillas del Danubio. Sus puentes, el Parlamento y sus baños termales hacen de la ciudad una de las más fotogénicas de Europa central.',
       'Budapest was born from the union of Buda and Pest on the banks of the Danube. Its bridges, its Parliament and its thermal baths make it one of the most photogenic cities in Central Europe.',
       'Budapest è nata dall\'unione di Buda e Pest sulle rive del Danubio. I suoi ponti, il Parlamento e le terme ne fanno una delle città più fotogeniche dell\'Europa centrale.']
};
