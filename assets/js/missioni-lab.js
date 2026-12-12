/* Missioni della nave-laboratorio del libro «La nave», una lista per modulo.
   laboratorio.html le controlla mentre lo studente lavora (ogni modulo dà la verifica in verifica: { id: funzione })
   e le salva nella memoria del libro (libroNave.v3, lezioni[n].lab). Non contano per la bandiera delle lezioni.
   Solo testi: nessun dato nuovo. */
window.MISSIONI_LAB = {
  immersioni: { lezione: 15, lista: [
    { id: 'poppa', testo: 'Carica a poppa finché TA supera TF: leggi il TRIM' },
    { id: 'dritta', testo: 'Con almeno 1000 t a bordo, rimetti la nave on even keel' },
    { id: 'estiva', testo: 'Zona estiva, in mare: carica fino alla marca S senza sommergerla' },
    { id: 'dolce', testo: 'In acqua dolce carica fino alla F, poi esci in mare: dove arriva l\'acqua?' },
    { id: 'rosso', testo: 'Mar Rosso: carica fino alla marca in vigore' },
    { id: 'leone', testo: 'Golfo del Leone, 1-15 gennaio: carica fino alla marca in vigore' },
  ] },
  volume: { lezione: 17, lista: [
    { id: 'simpson', testo: 'Con Simpson e 4 intervalli, calcola il volume alla marca estiva (6 m)' },
    { id: 'dispari', testo: 'Prova Simpson con un numero dispari di intervalli' },
    { id: 'trapezi', testo: 'Con i trapezi, porta l\'errore del volume sotto l\'1%' },
    { id: 'immersioni', testo: 'Calcola il volume a nave scarica (3 m) e alla marca estiva (6 m)' },
  ] },
  dislocamento: { lezione: 18, lista: [
    { id: 'scarica', testo: 'A nave scarica, imbarca 100 t' },
    { id: 'carica', testo: 'Vicino al pieno carico, imbarca altre 100 t' },
    { id: 'pieno', testo: 'Porta la nave alla marca estiva, senza superarla' },
    { id: 'mano', testo: 'Spingi lo scafo in giù con la mano: quanto peso vale?' },
    { id: 'affonda', testo: 'Imbarca più della riserva di spinta' },
    { id: 'salmastra', testo: 'Alla marca estiva, porta la nave in un porto fluviale' },
    { id: 'fwa', testo: 'Alla marca estiva, porta la nave in acqua dolce e trova la FWA' },
  ] },
};
