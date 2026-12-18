/* 基础内容区：区域配置与旧版词库。分级词库在 vocabulary.js，筛选在 curriculum.js。 */
window.WB = window.WB || {};
WB.legacyWords = [
  ['forest','森林','/ˈfɒrɪst/','The forest is full of trees.','森林里长满了树。','自然'],
  ['river','河流','/ˈrɪvə(r)/','A river runs through the valley.','一条河流穿过山谷。','自然'],
  ['mountain','山；山脉','/ˈmaʊntən/','We can see a mountain.','我们能看见一座山。','自然'],
  ['flower','花','/ˈflaʊə(r)/','This flower is yellow.','这朵花是黄色的。','自然'],
  ['cloud','云','/klaʊd/','A cloud floats in the sky.','一朵云漂浮在天空中。','自然'],
  ['stone','石头','/stəʊn/','There is a stone on the path.','小路上有一块石头。','自然'],
  ['water','水','/ˈwɔːtə(r)/','Please drink some water.','请喝一些水。','自然'],
  ['leaf','叶子','/liːf/','The leaf is green.','这片叶子是绿色的。','自然'],
  ['brave','勇敢的','/breɪv/','The brave girl helps her friend.','那个勇敢的女孩帮助了她的朋友。','旅途'],
  ['explore','探索','/ɪkˈsplɔː(r)/','We explore a new place.','我们探索一个新地方。','旅途'],
  ['bridge','桥','/brɪdʒ/','Walk across the bridge.','走过这座桥。','旅途'],
  ['light','光；光线','/laɪt/','The sun gives us light.','太阳带给我们光明。','旅途'],
  ['travel','旅行','/ˈtrævl/','I like to travel with my family.','我喜欢和家人一起旅行。','旅途'],
  ['island','岛','/ˈaɪlənd/','There is a small island in the sea.','海里有一座小岛。','旅途'],
  ['follow','跟随','/ˈfɒləʊ/','Follow the path to the river.','沿着小路走到河边。','旅途'],
  ['find','找到','/faɪnd/','Can you find the key?','你能找到钥匙吗？','旅途'],
  ['friend','朋友','/frend/','My friend is kind.','我的朋友很友善。','伙伴'],
  ['share','分享','/ʃeə(r)/','We share our books.','我们分享自己的书。','伙伴'],
  ['listen','听；倾听','/ˈlɪsn/','Listen to the birds.','听听鸟儿的声音。','伙伴'],
  ['learn','学习','/lɜːn/','We learn a new word today.','我们今天学习一个新单词。','伙伴'],
  ['help','帮助','/help/','I can help you.','我可以帮助你。','伙伴'],
  ['happy','快乐的','/ˈhæpi/','We are happy to see you.','见到你我们很开心。','伙伴'],
  ['together','一起','/təˈɡeðə(r)/','Let us read together.','让我们一起阅读。','伙伴'],
  ['dream','梦想','/driːm/','My dream is to be a teacher.','我的梦想是成为一名教师。','伙伴']
].map(([en,zh,phonetic,example,translation,theme])=>({id:en,en,zh,phonetic,example,translation,theme}));
WB.regions = [
  {id:'moss',name:'苔角守护兽',title:'自然的低语',theme:'自然',color:0x637957,x:-8,z:0},
  {id:'amber',name:'琥珀巡游者',title:'勇者的旅途',theme:'旅途',color:0x9f7040,x:15,z:-24},
  {id:'moon',name:'月辉守望者',title:'伙伴的约定',theme:'伙伴',color:0x737c91,x:-17,z:-48}
];
