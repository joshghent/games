export interface HistoricEvent {
  year: number;
  text: string;
}

const LIST = `
-753|Rome was founded, according to legend
-490|The Battle of Marathon
-399|Socrates was put to death
-44|Julius Caesar was assassinated
79|Vesuvius buried Pompeii
1066|The Battle of Hastings
1086|The Domesday Book was completed
1096|The First Crusade set out
1170|Thomas Becket was murdered
1215|Magna Carta was sealed
1314|The Battle of Bannockburn
1415|The Battle of Agincourt
1431|Joan of Arc was burned at the stake
1453|Constantinople fell to the Ottomans
1485|Richard III died at Bosworth
1492|Columbus reached the Americas
1517|Martin Luther posted his 95 Theses
1536|Anne Boleyn was beheaded
1545|The Mary Rose sank
1564|William Shakespeare was born
1588|The Spanish Armada was defeated
1605|The Gunpowder Plot failed
1616|William Shakespeare died
1620|The Mayflower sailed to America
1649|Charles I was executed
1666|The Great Fire of London
1687|Newton published his laws of motion
1707|England and Scotland united as Great Britain
1755|A great earthquake destroyed Lisbon
1773|The Boston Tea Party
1776|The US Declaration of Independence
1783|The first manned hot air balloon flight
1789|The storming of the Bastille
1791|Mozart died
1796|Edward Jenner gave the first smallpox vaccination
1799|The Rosetta Stone was found
1804|Napoleon crowned himself emperor
1805|The Battle of Trafalgar
1807|Britain banned the slave trade
1813|Pride and Prejudice was published
1815|The Battle of Waterloo
1818|Frankenstein was published
1829|The Metropolitan Police was founded
1833|Britain passed the law to abolish slavery
1837|Victoria became queen
1840|The Penny Black stamp went on sale
1843|A Christmas Carol was published
1848|Gold was found in California
1851|The Great Exhibition opened in Hyde Park
1854|The Charge of the Light Brigade
1859|Darwin published On the Origin of Species
1861|The American Civil War began
1863|The London Underground opened
1865|Abraham Lincoln was assassinated
1865|Alice in Wonderland was published
1869|The Suez Canal opened
1872|The first FA Cup final
1876|Bell patented the telephone
1877|The first Wimbledon tournament
1883|Krakatoa erupted
1886|The Statue of Liberty was dedicated
1886|Coca-Cola went on sale
1888|Jack the Ripper terrorised Whitechapel
1889|The Eiffel Tower opened
1890|Vincent van Gogh died
1894|Tower Bridge opened
1896|The first modern Olympic Games
1897|Dracula was published
1901|Queen Victoria died
1901|The first Nobel Prizes were awarded
1902|The first Teddy bears went on sale
1903|The Wright brothers' first powered flight
1903|The first Tour de France
1905|Einstein published special relativity
1906|A great earthquake hit San Francisco
1908|The Ford Model T went on sale
1909|Blériot flew across the English Channel
1911|Amundsen reached the South Pole
1911|The Mona Lisa was stolen from the Louvre
1912|The Titanic sank
1914|Archduke Franz Ferdinand was shot
1914|The Panama Canal opened
1916|The Easter Rising in Dublin
1917|The Russian Revolution
1918|The First World War ended
1918|The first women won the vote in the UK
1919|Alcock and Brown flew the Atlantic non-stop
1920|Prohibition began in the United States
1922|Tutankhamun's tomb was discovered
1922|The BBC was founded
1923|The first match at Wembley Stadium
1926|Winnie-the-Pooh was published
1926|The General Strike in Britain
1927|The Jazz Singer brought sound to cinema
1928|Fleming discovered penicillin
1928|Mickey Mouse first appeared in Steamboat Willie
1929|The Wall Street Crash
1930|The first football World Cup
1930|Pluto was discovered
1931|The Empire State Building opened
1932|Sydney Harbour Bridge opened
1933|Hitler became Chancellor of Germany
1935|Monopoly was first sold by Parker Brothers
1936|Edward VIII gave up the throne
1937|The Hindenburg airship disaster
1937|The Golden Gate Bridge opened
1937|Snow White and the Seven Dwarfs premiered
1937|The Hobbit was published
1939|The Second World War began
1939|The Wizard of Oz was released
1940|The Dunkirk evacuation
1940|The cave paintings at Lascaux were found
1941|The attack on Pearl Harbor
1942|Casablanca premiered
1944|The D-Day landings
1945|Atomic bombs were dropped on Japan
1945|The United Nations was founded
1946|The first bikini went on show
1947|India became independent
1947|Chuck Yeager broke the sound barrier
1948|The NHS began
1948|The state of Israel was declared
1949|Nineteen Eighty-Four was published
1949|NATO was founded
1950|The Korean War began
1952|The Mousetrap opened in London
1952|The Great Smog of London
1953|Hillary and Tenzing climbed Everest
1953|The structure of DNA was revealed
1953|Queen Elizabeth II was crowned
1954|Roger Bannister ran a four-minute mile
1954|Food rationing ended in Britain
1955|Disneyland opened in California
1955|ITV began broadcasting
1956|The first Eurovision Song Contest
1956|The Suez Crisis
1957|Sputnik was launched
1958|The modern Lego brick was patented
1959|The Barbie doll went on sale
1959|The first section of the M1 opened
1960|Coronation Street began
1960|Psycho was released
1961|Yuri Gagarin went into space
1961|The Berlin Wall went up
1962|The Cuban Missile Crisis
1962|The first James Bond film, Dr. No
1962|Marilyn Monroe died
1963|John F. Kennedy was assassinated
1963|Doctor Who began
1963|The Great Train Robbery
1964|Nelson Mandela was jailed for life
1964|The first Top of the Pops
1965|Winston Churchill died
1965|The Sound of Music was released
1966|England won the football World Cup
1967|The first human heart transplant
1967|The Beatles released Sgt. Pepper
1968|Martin Luther King Jr. was assassinated
1969|The first people walked on the Moon
1969|The Woodstock festival
1969|Monty Python's Flying Circus began
1970|The first Glastonbury Festival
1971|Britain switched to decimal money
1972|The Watergate break-in
1973|Britain joined the European Communities
1973|Sydney Opera House opened
1973|Pink Floyd released The Dark Side of the Moon
1974|ABBA won Eurovision with Waterloo
1974|The Terracotta Army was discovered
1974|Richard Nixon resigned
1975|The Vietnam War ended
1975|Microsoft was founded
1975|Jaws was released
1975|Fawlty Towers began
1976|Concorde began passenger flights
1976|Apple was founded
1977|Star Wars was released
1977|Elvis Presley died
1978|The first test-tube baby was born
1978|Grease was released
1979|Margaret Thatcher became Prime Minister
1979|The Sony Walkman went on sale
1980|John Lennon was shot
1980|Mount St Helens erupted
1980|Pac-Man was released
1981|Charles and Diana were married
1981|The first Space Shuttle flight
1981|The first London Marathon
1982|The Falklands War
1982|Michael Jackson released Thriller
1982|E.T. was released
1984|The first Apple Macintosh
1984|Band Aid released Do They Know It's Christmas?
1985|Live Aid
1985|EastEnders began
1985|Back to the Future was released
1986|The Chernobyl disaster
1986|The Challenger Space Shuttle disaster
1987|The Simpsons first appeared on TV
1987|The Great Storm hit southern England
1989|The Berlin Wall came down
1989|The Nintendo Game Boy went on sale
1990|Nelson Mandela was freed
1990|The Hubble Space Telescope was launched
1991|The Soviet Union broke up
1991|Freddie Mercury died
1992|The first text message was sent
1992|The Premier League began
1993|Jurassic Park was released
1994|The Channel Tunnel opened
1994|The first National Lottery draw in the UK
1994|Friends began
1995|Toy Story was released
1996|Dolly the sheep was born
1996|The Spice Girls released Wannabe
1997|Princess Diana died
1997|The first Harry Potter book was published
1997|Britain handed back Hong Kong
1997|Titanic, the film, was released
1998|Google was founded
1998|The Good Friday Agreement
1999|The Matrix was released
2000|The London Eye opened to the public
2001|The 9/11 attacks
2001|Wikipedia was launched
2001|The first iPod
2002|Euro notes and coins came into use
2003|Concorde made its last flight
2003|England won the Rugby World Cup
2004|Facebook was launched
2004|The Boxing Day tsunami
2005|The first YouTube video was uploaded
2005|Hurricane Katrina hit New Orleans
2006|Twitter was launched
2007|The first iPhone went on sale
2008|Lehman Brothers collapsed
2008|Barack Obama was first elected president
2009|Michael Jackson died
2009|Avatar was released
2010|Instagram was launched
2010|The Burj Khalifa opened
2010|The Chilean miners were rescued
2011|William and Kate were married
2012|London last hosted the Olympics
2013|Andy Murray first won Wimbledon
2013|Richard III's remains were identified
2014|Scotland voted to stay in the UK
2015|Princess Charlotte was born
2016|The UK voted to leave the EU
2016|Leicester City won the Premier League
2016|David Bowie died
2018|Harry and Meghan were married
2019|Fire damaged Notre-Dame in Paris
2020|The first UK Covid lockdown
2021|A ship blocked the Suez Canal for six days
2022|Queen Elizabeth II died
2022|ChatGPT was launched
2023|King Charles III was crowned
2024|Paris hosted the Olympics for the third time
`;

export const EVENTS: HistoricEvent[] = LIST.trim()
  .split("\n")
  .map((line) => {
    const cut = line.indexOf("|");
    return { year: Number(line.slice(0, cut)), text: line.slice(cut + 1) };
  });

export const yearText = (year: number) => (year < 0 ? `${-year} BC` : String(year));
