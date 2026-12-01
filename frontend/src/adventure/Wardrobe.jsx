import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useNavigate } from 'react-router-dom';
import { Explorer } from '../game/actors/GlbTravelers';
import { coats, hats, normalizeLook } from '../game/actors/appearance';
import './Wardrobe.css';

export default function Wardrobe({ look, onSave }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(() => normalizeLook(look));
  const [turn, setTurn] = useState(.14);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const saved = normalizeLook(look);
  const dirty = Object.keys(saved).some(key => saved[key] !== draft[key]);
  useEffect(() => {
    setDraft(normalizeLook(look));
  }, [look?.form, look?.hat, look?.coat]);

  function choose(key, value) {
    setDraft(prev => ({ ...prev, [key]: value }));
    setMessage('');
  }
  async function apply(play) {
    if (saving) return;
    setSaving(true);
    try {
      if (dirty) await onSave(draft);
      if (play) navigate('/game3d');
      else setMessage('Đã lưu nhân vật.');
    } catch {
      setMessage('Chưa lưu được nhân vật. Hãy thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return <section className="vv-wardrobe" id="nhan-vat" aria-label="Tủ đồ Bến Vạn Sắc">
    <div className="wardrobe-stage">
      <div className="wardrobe-portrait" aria-label={'Xem trước nhân vật ' + (draft.form === 'nu' ? 'nữ' : 'nam')}>
        <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position:[0,1.45,4.5], fov:33 }}
          onCreated={({camera}) => camera.lookAt(0,1.04,0)}>
          <hemisphereLight args={['#fff5e7','#b9a68c',1.8]}/>
          <directionalLight position={[3,5,4]} intensity={2}/>
          <group rotation-y={turn}><Explorer look={draft} preview/></group>
          <mesh position-y={-.033}><cylinderGeometry args={[.62,.67,.065,36]}/><meshStandardMaterial color="#ac9475" roughness={.95}/></mesh>
        </Canvas>
      </div>
      <div className="wardrobe-spin"><button type="button" aria-label="Xoay trái" onClick={() => setTurn(turn - Math.PI/4)}>↶</button><span>Xoay nhân vật</span><button type="button" aria-label="Xoay phải" onClick={() => setTurn(turn + Math.PI/4)}>↷</button></div>
    </div>
    <div className="wardrobe-settings">
      <h2>Tủ đồ Bến Vạn Sắc</h2>
      <fieldset disabled={saving}><legend>Nhân vật</legend><div className="wardrobe-choices">
        {[['nam','Nam','Áo ngũ thân'],['nu','Nữ','Áo dài hai tà']].map(([id,title,detail]) =>
          <button type="button" key={id} aria-pressed={draft.form===id} onClick={() => choose('form',id)}><strong>{title}</strong><small>{detail}</small></button>)}
      </div></fieldset>
      <fieldset disabled={saving}><legend>Màu áo</legend><div className="wardrobe-choices">
        {coats.map(([color,label]) => <button type="button" key={color} aria-pressed={draft.coat===color} onClick={() => choose('coat',color)}><i style={{backgroundColor:color}}/>{label}</button>)}
      </div></fieldset>
      <fieldset disabled={saving}><legend>Phụ kiện</legend><div className="wardrobe-choices">
        {hats.map(([id,label]) => <button type="button" key={id} aria-pressed={draft.hat===id} onClick={() => choose('hat',id)}>{label}</button>)}
      </div></fieldset>
      <div className="wardrobe-actions"><button type="button" disabled={saving || !dirty} onClick={() => apply(false)}>{saving?'Đang lưu…':'Lưu nhân vật'}</button>
        <button type="button" disabled={saving} onClick={() => apply(true)}>{dirty?'Lưu và vào game':'Vào Bến Vạn Sắc'} →</button></div>
      <p role="status">{message || (dirty?'Có thay đổi chưa lưu.':'')}</p>
    </div>
  </section>;
}
