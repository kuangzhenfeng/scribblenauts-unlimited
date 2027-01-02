import * as T from 'three';
import type { Theatre } from './Theatre';

// 标题页的立体书。窄屏把书托到按钮上方，横屏给左侧操作区留出空间。
export function cover(theatre: Theatre) {
  const { props, renderer, sun, camera, host } = theatre;
  renderer.domElement.style.background = `
    radial-gradient(circle at 9% 14%, #fff7c5 0 4vmin, #ffe6a9a3 4.2vmin, transparent 34vmin),
    linear-gradient(168deg, #287bbe, #66cde9 44%, #ffefbe 85%, #ffb58e)`;
  theatre.scene.fog = new T.Fog(0xb8e5f4, camera.position.z+7, camera.position.z+65);
  const city = theatre.add('SkyCity',0,0,-31,1);
  city.rotation.x = 0.17;
  const mill = theatre.add('MillIsland',0,0,-37,1);
  const sails = theatre.add('MillSails',0,1.32,0.74,1,mill);
  const banks = [theatre.add('CloudBank',0,0,-44,1), theatre.add('CloudBank',0,0,-23,1)];
  const wisps = [[0.01,0.33,0.09],[0.41,0.12,0.046],[0.98,0.46,0.12],[0.22,0.64,0.107]]
    .map(([x,y,size]) => ({ mesh: theatre.add('Cloud',0,0,-39,1), x, y, size }));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.position.set(-8,16,9);
  Object.assign(sun.shadow.camera, { left:-12, right:12, top:12, bottom:-12, near:1, far:55 });
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias = 0.022;
  const book = new T.Group();
  props.add(book);
  theatre.add('Book',0,0,0,1,book);
  theatre.add('Valley',0,0,0,1,book);
  theatre.add('Keep',2.31,0.86,-0.35,1.06,book);
  const balloon = theatre.add('Messenger',-3.33,4.6,-0.9,1.17,book);
  book.traverse(node => { node.castShadow = node.receiveShadow = true; });
  const clouds = [[8,0.43,1,0.73],[-8,0.04,4,1.31]]
    .map(([x,y,z,s]) => ({ mesh: theatre.add('Cloud',x,y,z,s,book), y }));
  const birds = Array.from({ length: 3 }, (_,i) => theatre.add('Gull',1+i*1.2,7.32-i*0.35,-3,0.49,book));
  const stars = Array.from({ length: 24 }, (_,i) => {
    const angle = i*2.4;
    const distance = 9.1+i%5;
    return theatre.add('GuidingStar',Math.cos(angle)*distance,Math.sin(angle)*distance*0.71,-8,0.13+(i%4)*0.11);
  });
  book.rotation.order = 'YXZ';
  const start = performance.now();
  return () => {
    const { width, height } = host.scale;
    const narrow = width <= 720 && height > 410 && height >= width;
    const time = theatre.reduced ? 0 : (performance.now()-start)/1000;
    const bookHeight = height-280;
    const span = narrow ? Math.max(20.5, 16*width/Math.max(230,bookHeight)) : Math.max(28.5, 16*width/height);
    const vertical = span*height/width;
    camera.position.x = narrow ? 0 : -span*0.158;
    // 长屏把按钮上方的余量留给远城，避免热气球遮住主塔。
    const skyRoom = Math.max(0, bookHeight-0.8*width);
    const lift = Math.min(0.23*height,144)-0.38*skyRoom;
    camera.position.y = narrow ? 3-lift*span/width : 2.66;
    const skyWidth = Math.min(span,vertical*1.7);
    // 城市高约 8 个模型单位，给塔尖、瀑布和气球的起伏留白。
    const headroom = vertical/2-lift*span/width-6.4;
    const cityScale = narrow ? Math.min(span*0.067,headroom/10) : skyWidth*0.026;
    city.scale.setScalar(cityScale);
    city.position.x = camera.position.x + span*(narrow ? -0.05 : -0.267);
    const cityHeight = narrow ? vertical/2-headroom*0.56 : vertical*0.235;
    city.position.y = camera.position.y + cityHeight + 0.08*Math.sin(time*0.47);
    mill.scale.setScalar(skyWidth*0.032);
    mill.position.x = camera.position.x + span*0.39;
    mill.position.y = camera.position.y + vertical*(narrow ? 0.19 : 0.31) + 0.09*Math.cos(time*0.61);
    sails.rotation.z = 0.4-time*0.29;
    banks.forEach((bank,i) => {
      bank.scale.set(span*0.066,Math.min(vertical*0.115,span*0.09),1);
      bank.position.x = camera.position.x + span*(i ? -0.025 : 0.025)*Math.cos(time*0.13);
      bank.position.y = camera.position.y - vertical*(0.39+i*0.12);
    });
    wisps.forEach(({ mesh,x,y,size },i) => {
      mesh.scale.set(skyWidth*size,skyWidth*size*0.57,1);
      mesh.position.x = camera.position.x + span*(x-0.5+0.025*Math.sin(time*0.23+i));
      mesh.position.y = camera.position.y + vertical*(0.5-y);
    });
    book.rotation.set(0.48+Math.sin(time*0.38)*0.018,0,0,'YXZ');
    book.rotateY(-0.29+Math.sin(time*0.29)*0.11);
    balloon.position.y = 4.6+0.29*Math.sin(time*1.45);
    balloon.rotation.z = Math.cos(time*1.17)*0.067;
    clouds.forEach(({ mesh, y },i) => { mesh.position.y = y+0.11*Math.sin(time+i); });
    birds.forEach((bird,i) => {
      bird.position.x = 0.95+i*1.21+Math.sin(time*0.56)*1.45;
      bird.rotation.z = Math.sin(time*1.79+i)*0.23;
    });
    stars.forEach((star,i) => { star.rotation.z = i+time*0.28; });
    theatre.frame(span,vertical);
  };
}
