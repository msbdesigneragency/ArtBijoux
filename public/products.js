// Catalogue unique pour les fiches, la recherche, les favoris et les collections.
// Les prix et disponibilités ne sont pas publiés tant qu'ils ne sont pas confirmés.
const whiteFiles = [
  '0458fa40-250c-42a7-a600-8ad94c7e77d9.png','052bf27e-13a9-41e3-8375-e7bbb5c83671.png','1586d533-ec9a-4b35-8da7-f0a83a78fbd6.png','2796b9ed-414e-4ea1-a612-11ab56110f36.png',
  '364cc7b8-4048-45ee-ae0a-2797a1f52c8b.png','39f13677-6106-4a29-a4d6-282457a4928d.png','4295745f-11ad-4f35-864f-7a11adb7598b.png','52b01498-0e99-4555-9219-0e509bcb2113.png',
  '637cfd57-0abf-42ba-9bcf-434af81716ef.png','653d184d-e0a2-4784-8b22-65ec63261549.png','6d14ff1d-edba-40eb-b1d5-1ef0cd292e4d.png','87af8082-eda7-4b9a-8b4a-9a45fa1089e2.png',
  '8bbc394f-62f1-48cd-93c0-e0a0b4f92c6f.png','99181c6e-0bf5-4112-8f91-b3e5c677ad9f.png','9d883f38-68a2-45b3-a516-609d4e5ef038.png','a97fa6e9-d974-44cf-9a77-db40bebfe38c.png',
  'cc167346-0f85-49b8-95b3-85c8a75f4385.png','d435f57a-c199-4286-a89c-c9af409bb370.png','dd2c9ad1-5f2a-4eac-b29f-e5f6b5c0ce55.png','e260996c-dca4-48af-ad2f-68a02cbf8488.png',
  'e3ba339e-529f-418f-881c-208222a2a2dc.png','ed144430-215c-441c-88ee-3d0272fabbac.png','f5e0e53a-d052-41bc-bd6c-711f0d3e232b.png','febb479b-429b-440c-986b-98296b5491b6.png'
];
const velvetFiles = [
  '02dc0909-b04e-4954-880b-99b8f76dd0b4.png','1fd3a7cc-6ed6-485f-8eb0-b3e199c0c4b4.png','3b0eb54f-d1ef-4157-a5ff-42d05f0aa441.png','4690f8dc-0b90-4a2d-a0db-ed350d3ac7ef.png',
  '46becd17-477e-4e00-ac78-cdd25eac7a69.png','4adbeacc-6312-4d1c-b7d6-e58e1ade31c7.png','644715d0-fea5-484f-b79f-1984256843fc.png','72126278-7fce-46a0-9a3e-9c9b02180080.png',
  '782147cc-d2ab-4d2f-9195-12ef0f1714d8.png','9dee1869-37aa-48d5-aa44-c78b7e0da870.png','a23259e6-6178-49ce-8e3c-6dd08eccf48b.png','a4e68065-f590-4364-887c-3699b65680a7.png',
  'b1714540-d2f2-45b9-aaa4-98870e5ba8b6.png','b28fc81d-4f66-4326-80d2-e00754c81bc0.png','c0a6d081-b122-4435-98f2-c8072c7c0804.png','ce0a2715-61ea-4496-8205-8587da025ba9.png',
  'd0917eb2-c292-45fa-989d-d1b19310d39c.png','d27b22b9-40cd-4bc4-8f94-82b32351592f.png','d375c92c-d073-4bdb-b2c0-2e6e619e934e.png','e801aedf-bbb9-4deb-b0af-222b97d231b3.png',
  'eaa8ce45-aef2-4f1b-a666-d875b79b105d.png','ec4dded7-616b-4586-9819-9ebe17193fe9.png','f6beb1d8-3d33-4c65-96d3-f0eb4976aa50.png','fb70eb70-598d-40ef-9275-7e5d1b395089.png'
];

const productRows = [
  ['bague-pavee-lumiere','Bague pavée lumière','bagues',13],
  ['bracelet-trefle','Bracelet trèfle','bracelets',9],
  ['bague-eclat-geometrique','Bague éclat géométrique','bagues',16],
  ['bague-solitaire-carree','Bague solitaire carrée','bagues',23],
  ['bracelet-perle-pave','Bracelet perlé pavé','bracelets',3],
  ['bague-graphique','Bague graphique','bagues',5],
  ['parure-fil-dor','Parure fil d’or','parures',12],
  ['bague-entrelacee','Bague entrelacée','bagues',2],
  ['bague-halo-rectangulaire','Bague halo rectangulaire','bagues',0],
  ['bracelet-clou','Bracelet clou','bracelets',1],
  ['bracelet-chaine-sculptee','Bracelet chaîne sculptée','bracelets',22],
  ['bague-double-pavee','Bague double pavée','bagues',18],
  ['boucles-constellation','Boucles d’oreilles constellation','boucles-oreilles',6],
  ['creoles-cannelees','Créoles cannelées','boucles-oreilles',10],
  ['boucles-pavees','Boucles d’oreilles pavées','boucles-oreilles',21],
  ['anneau-lisse','Anneau lisse','bagues',19],
  ['bracelet-maillons','Bracelet à maillons','bracelets',15],
  ['bracelet-rayonnant','Bracelet rayonnant','bracelets',4],
  ['bracelet-medallions','Bracelet à médaillons','bracelets',17],
  ['bracelet-perle-or','Bracelet perlé','bracelets',14],
  ['boucles-geometriques','Boucles d’oreilles géométriques','boucles-oreilles',20],
  ['pendentif-medaille','Pendentif médaille','pendentifs',14],
  ['boucles-puces','Boucles d’oreilles puces','boucles-oreilles',8],
  ['bracelet-chaine-prestige','Bracelet chaîne prestige','bracelets',11]
];

window.ART_PRODUCTS = productRows.map(([slug,name,category,velvetIndex], i) => ({
  id: slug,
  slug,
  name,
  category,
  priceMAD: null,
  availability: null,
  description: 'Une création Art Bijoux, présentée avec soin. Pour connaître ses détails et sa disponibilité, contactez la boutique.',
  whiteImage: `/products-white/${whiteFiles[i]}`,
  velvetImage: `/products-velvet/${velvetFiles[velvetIndex]}`
}));

window.ART_CATEGORIES = [
  { slug: 'bagues', label: 'Bagues', product: 'bague-halo-rectangulaire' },
  { slug: 'bracelets', label: 'Bracelets', product: 'bracelet-clou' },
  { slug: 'pendentifs', label: 'Pendentifs', product: 'pendentif-medaille' },
  { slug: 'boucles-oreilles', label: 'Boucles d’oreilles', product: 'creoles-cannelees' },
  { slug: 'parures', label: 'Parures', product: 'parure-fil-dor' }
];
