// 18 道题归到 7 个知识点。网页和本机服务共用这一份。
const townPoints=[
 {id:'round',name:'长方形的周长',tasks:['garden.fence']},
 {id:'unit',name:'面积与单位换算',tasks:['garden.path','farm.wheat']},
 {id:'para',name:'平行四边形的面积',tasks:['garden.lawn','puzzle.lawn','bay.shade']},
 {id:'tri',name:'三角形的面积',tasks:['garden.flowerbed','puzzle.flowerbed','bay.sail']},
 {id:'trap',name:'梯形的面积',tasks:['garden.pond','puzzle.pond','farm.orchard','sky.deck']},
 {id:'mix',name:'组合图形的面积',tasks:['garden.pavilion','garden.sea','sky.rocket']},
 {id:'tile',name:'密铺',tasks:['tiling.shapes','tiling.floor']}
]
if(typeof module!=='undefined'&&module.exports)module.exports={townPoints}
