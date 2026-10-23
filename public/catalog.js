/* Fonte: fotos do cardápio publicadas pela Carvalho Brownie no Google Maps, jul/2025.
   Validar valores e disponibilidade com a loja antes do lançamento comercial. */
window.CATALOG = [
 {id:'brownie-love',name:'Brownie Love',cat:'doces',desc:'Brownie, sorvete e morango. Uma combinação para se apaixonar.',price:2200,tag:'Para adoçar',featured:true,art:'brownie',short:'Brownie + sorvete + morango'},
 {id:'brownie-paixao',name:'Brownie Paixão',cat:'doces',desc:'Brownie acompanhado de sorvete. Simplesmente uma boa ideia.',price:1600,art:'brownie',featured:true,short:'Brownie + sorvete'},
 {id:'brownie-explosao',name:'Brownie Explosão',cat:'doces',desc:'Brownie, sorvete e calda de chocolate. Chocolate em cada colherada.',price:1900,art:'brownie',featured:true,short:'Brownie + sorvete + calda'},
 {id:'carola',name:'Carola',cat:'doces',desc:'Banana, queijo, sorvete e canela.',price:2200,art:'sweet'},
 {id:'dois-amores',name:'Taça Dois Amores',cat:'doces',desc:'Mousse de Ninho, mousse de chocolate, Nutella e brownie.',price:2500,art:'sweet'},
 {id:'ferrero',name:'Taça Ferrero Rocher',cat:'doces',desc:'Mousse de chocolate, brownie, amendoim, Nutella e Ferrero Rocher.',price:2700,art:'sweet'},
 {id:'batata',name:'Batata frita',cat:'salgados',desc:'Porção de 300 g com queijo ralado e molho rosé.',price:2000,art:'savory',featured:true,tag:'Para compartilhar',short:'300 g · queijo e molho rosé'},
 {id:'mini-coxinhas',name:'Mini coxinhas',cat:'salgados',desc:'12 unidades acompanhadas de molho rosé.',price:2000,art:'savory',short:'12 unidades + molho rosé'},
 {id:'coxinha',name:'Coxinha',cat:'salgados',desc:'Escolha o recheio para acompanhar sua pausa.',price:600,art:'savory',options:[{label:'Recheio',values:[['Frango com Catupiry',600],['Carne',600],['Charque',600]]}]},
 {id:'escondidinho',name:'Escondidinho',cat:'refeicoes',desc:'Acompanha arroz e batata palha. Escolha sua versão.',price:2500,art:'meal',featured:true,short:'Com arroz e batata palha',options:[{label:'Recheio',values:[['Frango',2500],['Carne moída',2800],['Carne seca',3000]]}]},
 {id:'lasanha',name:'Lasanha',cat:'refeicoes',desc:'Acompanha arroz e batata palha. Escolha o sabor e a porção.',price:2700,art:'meal',options:[{label:'Sabor e tamanho',values:[['Frango · individual',2700],['Carne · individual',3000],['Frango · 2 pessoas',3800],['Carne · 2 pessoas',4000]]}]},
 {id:'macarronada',name:'Macarronada',cat:'refeicoes',desc:'Escolha frango ou carne para sua refeição.',price:2000,art:'meal',options:[{label:'Sabor',values:[['Frango',2000],['Carne',2400]]}]},
 {id:'cuscuz',name:'Cuscuz recheado',cat:'refeicoes',desc:'Recheio com queijo. Acompanha salada.',price:2000,art:'meal',options:[{label:'Recheio',values:[['Calabresa e queijo',2000],['Charque e queijo',2200],['Frango e queijo',2200]]}]},
 {id:'tapioca',name:'Tapioca rendada',cat:'salgados',desc:'Escolha seu recheio e aproveite.',price:1000,art:'savory',options:[{label:'Recheio',values:[['Queijo',1000],['Mista',1000],['Carne seca',1200],['Frango com queijo',1000]]}]},
 {id:'panqueca',name:'Panqueca',cat:'refeicoes',desc:'Disponível nos sabores frango ou carne.',price:800,art:'meal',options:[{label:'Recheio',values:[['Frango',800],['Carne',800]]}]},
 {id:'shake',name:'Milk-shake',cat:'bebidas',desc:'Um gole de felicidade. Escolha seu sabor.',price:1100,art:'drink',featured:true,tag:'Pausa gelada',short:'Morango, chocolate ou Ninho',options:[{label:'Sabor',values:[['Morango',1100],['Chocolate',1100],['Ninho com Nutella',1600]]}]},
 {id:'suco',name:'Suco natural',cat:'bebidas',desc:'Escolha a fruta e a versão do seu suco.',price:700,art:'drink',options:[{label:'Fruta',values:['Acerola','Cajá','Graviola','Maracujá','Morango']},{label:'Tamanho',values:[['Copo',700],['Jarra',1600],['Ao leite',1800]]}]},
 {id:'refri',name:'Refrigerante em lata',cat:'bebidas',desc:'Escolha sua bebida para acompanhar.',price:500,art:'drink',options:[{label:'Bebida',values:[['Guaraná',500],['Guaraná Zero',500],['Soda',500],['Fanta',500],['Coca-Cola',600],['Coca-Cola Zero',600]]}]},
 {id:'litro',name:'Refrigerante 1 litro',cat:'bebidas',desc:'Uma opção para dividir à mesa.',price:800,art:'drink',options:[{label:'Bebida',values:[['Guaraná · 1 litro',800],['Coca-Cola · 1 litro',900]]}]},
 {id:'h2o',name:'H2O',cat:'bebidas',desc:'Para acompanhar seu pedido.',price:600,art:'drink'},
 {id:'agua',name:'Água',cat:'bebidas',desc:'Escolha sua opção.',price:200,art:'drink',options:[{label:'Tipo',values:[['Sem gás',200],['Com gás',300],['Tônica',500]]}]}
];
