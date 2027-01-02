import * as T from 'three';
import { getCustomDef, getEntry } from '@/core/data/dictionary/Dictionary';
import type { LevelData } from '@/core/types/level';
import type { GameEntity } from '@/game/Entity';
import type { EntityManager } from '@/game/EntityManager';
import { hashString, mulberry32 } from '@/util/rng';
import type { Model } from '../render/Models';
import { Theatre } from './Theatre';
import { dressGeometry } from './Wardrobe';

const skies: Record<string, string> = {
  jungle: '#56bfdf, #fff3be 74%', snow: '#5879ae, #92e3ec 43%, #fff2dd 76%',
  desert: '#e97a57, #ffd577 44%, #ffe8b4 71%', cave: '#191838, #635197 47%, #5ea9ad 78%',
  volcano: '#412340, #b84744 48%, #ffad60 78%',
};
const decorations: Record<string, string> = {
  'ruin-pillar':'pillar', fence:'Fence', totem:'totem-mini', snowflake:'Snowflake', stalactite:'Stalactite',
};

interface Actor {
  model: Model;
  mesh: Model;
  shadow: T.Mesh;
  wardrobe: string;
}

// 用世界像素布置正交舞台，沿 z 分层。摄像机的缩放、跟随、拾取均以 Phaser 为准。
export class Stage {
  private readonly actors = new Map<GameEntity, Actor>();
  private readonly far = new T.Group();
  private readonly middle = new T.Group();
  private readonly foreground = new T.Group();
  private readonly motes: Model[] = [];
  private readonly shadowMaterial = new T.MeshBasicMaterial({ color:0x32213c, transparent:true, opacity:0.21, depthWrite:false });
  private readonly ground: { x: number; top: number; half: number }[] = [];
  private readonly extent = new T.Vector3();
  private readonly quizSet = new T.Group();
  private quiz?: { x: number; y: number; size: number; spacing: number };
  private horizon = 0;
  private theme = 'jungle';

  constructor(readonly art: Theatre, private readonly entities: EntityManager) {
    const host = art.host;
    art.scene.add(this.far, this.middle, this.foreground, this.quizSet);
    host.events.on('postupdate', this.draw, this);
    host.events.once('shutdown', () => {
      host.events.off('postupdate', this.draw, this);
      for (const actor of this.actors.values()) this.release(actor);
      this.shadowMaterial.dispose();
    });
  }

  // 保留 Phaser 的物理挂载点。没有对应模型的动态 AI 图形继续由原渲染器处理。
  anchor(entity: GameEntity) {
    if (!this.lookup(entity)) return;
    return this.art.host.add.zone(entity.bodyPositionX,entity.bodyPositionY,1,1);
  }

  private lookup(entity: GameEntity) {
    const key = entity.rendererId === 'maxwell' ? 'hero' : getCustomDef(entity.typeId)?.baseTypeId ?? entity.typeId;
    return this.art.models.get(key) ?? this.art.models.get(entity.rendererId);
  }

  private landscape(theme: string, seed: string) {
    this.theme = theme;
    this.art.renderer.domElement.style.background = 'linear-gradient('+skies[theme]+')';
    const dark = theme === 'cave' || theme === 'volcano';
    this.art.scene.fog = new T.Fog(dark ? 0x624262 : 0xfff1d3, 6250, 8700);
    this.far.clear();
    this.middle.clear();
    this.foreground.clear();
    this.motes.length = 0;
    const random = mulberry32(hashString(seed));
    for (let i = -1; i <= 1; i++) {
      this.art.add(theme+'-peaks',i*3200,-74,-1620,99,this.far);
      this.art.add(theme+'-ridge',i*2870,-105,-1110,91,this.middle);
    }
    for (let i = 0; i < 48; i++) {
      const cloud = !dark && i%6 === 0;
      const key = cloud ? 'Cloud' : theme === 'snow' ? 'Snowflake' : 'GuidingStar';
      const size = cloud ? 41+random()*42 : 3+random()*13;
      const mote = this.art.add(key,random()*3500-1750,70+random()*734,-1320,size,this.middle);
      this.motes.push(mote);
    }
  }

  build(level: LevelData) {
    const { bounds, playerStart } = level;
    this.horizon = bounds.maxY-30;
    const theme = level.theme === 'meadow' ? 'jungle' : level.theme;
    this.landscape(theme,level.id);
    const random = mulberry32(hashString(level.id));
    const origin = playerStart.x * 0.73;
    const landmark = this.art.landmark(level);
    const building = this.art.add(landmark, origin + 216, -5, -790, landmark === 'Keep' ? 51 : 76, this.foreground);
    building.rotation.y = -0.22;
    // 布景只摆放环境模型，避免玩家把远景误认为可拖动物体。
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const x = origin + i * 490 + 186 + random() * 96;
      const trees = (theme === 'jungle' || theme === 'snow') && Math.abs(i) % 2 === 1;
      const key = trees ? 'Fir' : theme + '-landmark';
      const size = (trees ? 84 : 40) * (0.77 + random() * 0.67);
      this.art.add(key, x, -12, -948, size, this.foreground).rotation.y = (random() - 0.5) * 0.85;
    }
    if (theme==='jungle' || theme==='snow') {
      this.art.add('Messenger',origin-295,330,-668,39,this.foreground);
    }
    this.art.props.clear();
    this.ground.length = 0;
    const width = bounds.maxX-bounds.minX;
    const segments = Math.ceil(width/240);
    for (let i=0;i<segments;i++) {
      const length = width/segments;
      const x = bounds.minX+(i+0.5)*length;
      const pages = this.art.add(theme+'-pages',x,-this.horizon,-98,100);
      pages.scale.set(length/4+0.04,165,78);
      this.ledge(x,this.horizon,length+0.12,24);
    }
    this.ground.push({ x:(bounds.minX+bounds.maxX)/2, top:this.horizon, half:width/2 });
    for (const t of level.terrain ?? []) {
      this.ledge(t.x,t.y-t.h/2,t.w,t.h);
      this.ground.push({ x:t.x,top:t.y-t.h/2,half:t.w/2 });
    }
    for (const d of level.decorations ?? []) {
      const key = decorations[d.kind] ?? d.kind;
      if (!this.art.models.has(key)) continue;
      const scale = (d.scale ?? 1)*(key==='Fence' ? 46 : 29);
      this.art.add(key,d.x,-Math.min(this.horizon,d.y+scale*0.6),-239,scale);
    }
    for (const {at} of level.transitions ?? []) {
      this.art.add('Portal',(at.minX+at.maxX)/2,-Math.min(this.horizon,at.maxY),-168,65);
    }
  }

  private ledge(x: number, top: number, width: number, height: number) {
    const block = this.art.add(this.theme+'-ledge',x,-top,-94,1);
    block.scale.set(width/4,height/0.425,54);
    block.rotation.x = 0.145;
  }

  arrangeQuiz(x: number, y: number, available: number, width: number) {
    const size = T.MathUtils.clamp(Math.min(available * 0.47, width / 3.75), 34, 148);
    this.quiz = { x, y, size, spacing: Math.min(width * 0.088, size * 0.48) };
    if (!this.quizSet.children.length) {
      this.landscape('jungle','quiz');
      this.art.add('Podium',0,0,-2.1,1,this.quizSet).rotation.x = 0.23;
      this.art.add('Curtain',0,-0.21,-4.8,1,this.quizSet);
      this.art.add('Messenger',-6.43,2.12,-6,0.68,this.quizSet);
      this.art.add('Keep',6.21,0.18,-6,0.69,this.quizSet);
    }
    this.horizon = y+size*0.51;
    const scale = Math.min(size * 0.58, width / 8.75);
    this.quizSet.scale.setScalar(scale);
    this.quizSet.children[0].scale.x = Math.min(1.18, width / (scale * 8.45));
    this.quizSet.position.set(x,-this.horizon,0);
  }

  answerSlot(index = 0) {
    const { x, y, spacing } = this.quiz!;
    const direction = index % 2 ? -1 : 1;
    return { spawnX: x + direction * (2.02 + Math.floor(index / 2) * 1.14) * spacing, spawnY: y };
  }

  // 优先展示最新六件答案，较早的物品沿用问答回合的清理规则。
  private layoutAnswers() {
    const answers = this.entities.all().filter(e => !e.critical).reverse();
    answers.forEach((entity, index) => {
      const e = entity as GameEntity;
      e.hidden = index >= 6;
      if (e.hidden) return;
      const { spawnX, spawnY } = this.answerSlot(index);
      e.body.position.x = spawnX;
      e.body.position.y = spawnY;
    });
  }

  private release(actor: Actor) {
    actor.mesh.removeFromParent();
    actor.shadow.removeFromParent();
    actor.mesh.material.dispose();
    if (actor.mesh.geometry !== actor.model.geometry) actor.mesh.geometry.dispose();
  }

  private actorFor(e: GameEntity, model: Model) {
    let actor = this.actors.get(e);
    if (actor?.model !== model) {
      if (actor) this.release(actor);
      const mesh = model.clone();
      mesh.material = model.material.clone();
      const shadow = new T.Mesh(this.art.models.get('Contact')!.geometry, this.shadowMaterial);
      actor = { model, mesh, shadow, wardrobe:'' };
      this.actors.set(e,actor);
      this.art.scene.add(mesh,shadow);
    }
    if (model.name === 'human') this.dress(actor,e);
    return actor;
  }

  // 只替换人物衬衫、裤子与肤色的顶点，避免染到帽子和眼睛。
  private dress(actor: Actor, e: GameEntity) {
    const {shirtColor, pantsColor, skinColor} = e.drawParams;
    const signature = [shirtColor,pantsColor,skinColor].join('/');
    if (actor.wardrobe===signature) return;
    const source = actor.model.geometry;
    const geometry = dressGeometry(source, shirtColor, pantsColor, skinColor);
    if (actor.mesh.geometry !== source) actor.mesh.geometry.dispose();
    actor.mesh.geometry = geometry;
    actor.wardrobe = signature;
  }

  private pose(e: GameEntity, model: Model) {
    const {mesh, shadow} = this.actorFor(e,model);
    mesh.visible = !e.hidden;
    shadow.visible = false;
    if (!mesh.visible) return;
    const { locomotion, facing, animTime, scale, colorOverride } = e.state;
    const entry = getEntry(e.typeId);
    const size = entry?.size ?? { width: 32, height: 32 };
    const quiz = this.quiz;
    const subject = quiz && e.critical;
    const extent = model.geometry.boundingBox!.getSize(this.extent);
    const tall = e.typeId==='human';
    const target = quiz ? (subject ? quiz.size : quiz.spacing * 0.97) : Math.max(size.width,size.height)*(tall ? 1.39 : 1.06);
    const factor = target*scale/Math.max(extent.x,extent.y,extent.z);
    const time = this.art.reduced ? 0 : animTime*0.001;
    const alive = entry?.category === 'creature';
    const walk = locomotion==='walk' && alive;
    const stride = walk ? Math.sin(time*13) : 0;
    const hop = walk ? 4*Math.abs(stride) : locomotion==='fly' ? 3*Math.sin(time*6) : 0;
    const wave = alive ? Math.sin(time*3.4)*0.018 : 0;
    const yaw = tall ? 0.46*facing : 0.19;
    const x = e.bodyPositionX;
    const feet = quiz ? e.bodyPositionY-quiz.y+this.horizon : e.bodyPositionY+size.height*scale/2;
    const z = e.isPlayer ? 140 : e.critical ? 86 : 12+e.layer*4;
    const tilt = e.bodyAngle+(e.dead ? Math.PI/2 : 0);
    const offset = quiz ? 0 : size.height*scale/2;
    mesh.position.set(x-Math.sin(tilt)*offset,-feet+hop+(1-Math.cos(tilt))*offset,z);
    mesh.rotation.set(quiz ? 0.15 : 0.09,yaw,-tilt+stride*0.089,'ZXY');
    mesh.scale.set(factor*(alive&&!tall ? facing : 1),factor*(1+wave),factor);
    const tint = colorOverride ?? e.drawParams.bodyColor ?? (getCustomDef(e.typeId) && e.drawParams.color);
    mesh.material.color.set(typeof tint==='string' ? tint : 0xffffff);
    let floor = quiz ? this.horizon : Infinity;
    for (const tile of this.ground) {
      if (Math.abs(x-tile.x)<=tile.half && tile.top>=feet-7 && tile.top<floor) floor=tile.top;
    }
    if (floor-feet>88) return;
    shadow.visible = true;
    shadow.position.set(x,-floor,z-3);
    shadow.scale.set(extent.x*factor*0.94,Math.max(3,extent.z*factor*0.16),1);
  }

  private draw() {
    const { host, camera } = this.art;
    const cam = host.cameras.main;
    const x = cam.scrollX+cam.width/2;
    const y = cam.scrollY+cam.height/2;
    camera.position.set(x,-y,6000);
    this.far.position.set(x*0.87,-this.horizon,-200);
    this.middle.position.set(x*0.64,-this.horizon,0);
    this.foreground.position.set(x*0.27,-this.horizon,0);
    const time = this.art.reduced ? 0 : host.time.now*0.001;
    this.motes.forEach((mote,i) => {
      mote.rotation.z = Math.sin(i+time*0.41)*(mote.name==='Cloud' ? 0.042 : 1);
    });
    for (const [e,actor] of this.actors) {
      if (this.entities.get(e.id)===e) continue;
      this.release(actor);
      this.actors.delete(e);
    }
    if (this.quiz) this.layoutAnswers();
    for (const entity of this.entities.all()) {
      const e = entity as GameEntity;
      const model = this.lookup(e);
      if (model) this.pose(e,model);
    }
    this.art.frame(cam.width/cam.zoom,cam.height/cam.zoom);
  }
}
