// Dignidades: términos egipcios y triplicidades de Dorotheus. Reglas de juicio: William Lilly, Christian Astrology (1647).
export const SIGNS = [
  ['Aries','♈','fuego','cardinal'],['Tauro','♉','tierra','fijo'],['Géminis','♊','aire','mutable'],
  ['Cáncer','♋','agua','cardinal'],['Leo','♌','fuego','fijo'],['Virgo','♍','tierra','mutable'],
  ['Libra','♎','aire','cardinal'],['Escorpio','♏','agua','fijo'],['Sagitario','♐','fuego','mutable'],
  ['Capricornio','♑','tierra','cardinal'],['Acuario','♒','aire','fijo'],['Piscis','♓','agua','mutable']
].map(([n,g,el,mo])=>({n,g,el,mo}));

export const CL = ['Su','Mo','Me','Ve','Ma','Ju','Sa'];            // planetas clásicos
export const PN = {Su:'Sol',Mo:'Luna',Me:'Mercurio',Ve:'Venus',Ma:'Marte',Ju:'Júpiter',Sa:'Saturno',
                   Ur:'Urano',Ne:'Neptuno',Pl:'Plutón',NN:'Nodo Norte',PF:'Parte de la Fortuna'};
export const PG = {Su:'☉',Mo:'☽',Me:'☿',Ve:'♀',Ma:'♂',Ju:'♃',Sa:'♄',Ur:'♅',Ne:'♆',Pl:'♇',NN:'☊',PF:'⊗'};
export const BODY = {Su:'Sun',Mo:'Moon',Me:'Mercury',Ve:'Venus',Ma:'Mars',Ju:'Jupiter',Sa:'Saturn',Ur:'Uranus',Ne:'Neptune',Pl:'Pluto'};
export const RANK = {Sa:7,Ju:6,Ma:5,Su:4,Ve:3,Me:2,Mo:1};          // pesado → ligero
export const BENEFIC = ['Ju','Ve'], MALEFIC = ['Sa','Ma'];

export const DOM = ['Ma','Ve','Me','Mo','Su','Me','Ve','Ma','Ju','Sa','Sa','Ju'];
export const EXA = {Su:[0,19],Mo:[1,3],Me:[5,15],Ve:[11,27],Ma:[9,28],Ju:[3,15],Sa:[6,21]};
// Triplicidades de Dorotheus [día, noche, cooperante] y términos egipcios (tabla de Chris Brennan).
export const TRIP = {fuego:['Su','Ju','Sa'],tierra:['Ve','Mo','Ma'],aire:['Sa','Me','Ju'],agua:['Ve','Ma','Mo']};
// Términos egipcios: [planeta, grado final] por signo. Los 12 signos verificados contra la tabla de Chris Brennan (2017).
const T = (s)=>s.split(' ').map(x=>[x.slice(0,2),+x.slice(2)]);
export const TERMS = [
  T('Ju6 Ve12 Me20 Ma25 Sa30'),T('Ve8 Me14 Ju22 Sa27 Ma30'),T('Me6 Ju12 Ve17 Ma24 Sa30'),
  T('Ma7 Ve13 Me19 Ju26 Sa30'),T('Ju6 Ve11 Sa18 Me24 Ma30'),T('Me7 Ve17 Ju21 Ma28 Sa30'),
  T('Sa6 Me14 Ju21 Ve28 Ma30'),T('Ma7 Ve11 Me19 Ju24 Sa30'),T('Ju12 Ve17 Me21 Sa26 Ma30'),
  T('Me7 Ju14 Ve22 Sa26 Ma30'),T('Me7 Ve13 Ju20 Ma25 Sa30'),T('Ve12 Ju16 Me19 Ma28 Sa30')
];
export const FACE_ORDER = ['Ma','Su','Ve','Me','Mo','Sa','Ju'];     // caldeo, desde 0° Aries
export const QUAL = {Sa:'fc',Ju:'hh',Ma:'hs',Su:'hs',Ve:'fh',Mo:'fh'}; // para radicalidad: misma naturaleza
export const ORB = {Su:15,Mo:12,Sa:10,Ju:12,Ma:7.5,Ve:8,Me:7};
export const ASPECTS = [[0,'conjunción'],[60,'sextil'],[90,'cuadratura'],[120,'trígono'],[180,'oposición']];
export const ASP_ANGLES = {0:'conjunción',60:'sextil',90:'cuadratura',120:'trígono',180:'oposición',240:'trígono',270:'cuadratura',300:'sextil'};
export const HOUSE_TOPICS = [
  [7,'Pareja, relación, conocer a alguien, socio, contrato'],[10,'Trabajo, carrera, jefe, reputación'],
  [2,'Dinero, ingresos, posesiones'],[3,'Hermanos, vecinos, viajes cortos, comunicaciones'],
  [4,'Casa, propiedad, padre, final del asunto'],[5,'Hijos, romance, placer, especulación'],
  [6,'Enfermedad, empleados, mascotas'],[8,'Deudas ajenas, herencias, muerte'],
  [9,'Viajes largos, estudios, visa, leyes'],[11,'Amigos, esperanzas, apoyos'],[12,'Secretos, enemigos ocultos, encierro'],
  [1,'Asuntos del propio consultante']
];
