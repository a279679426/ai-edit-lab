import React from 'react';
import {
  AbsoluteFill, Html5Audio, Img, OffthreadVideo, Sequence,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import './style.css';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const progress = (frame, start, end) => interpolate(frame, [start, end], [0, 1], clamp);
const pad = (n) => String(n).padStart(2, '0');

function Entrance({children, delay = 0, className = '', style, travel = 34}) {
  const frame = useCurrentFrame() - delay;
  const {fps} = useVideoConfig();
  const position = spring({fps, frame, config: {damping: 20, stiffness: 155, mass: 0.78}});
  return <div className={className} style={{...style, opacity: progress(frame, 0, 9),
    transform: `translateY(${(1 - position) * travel}px)`}}>{children}</div>;
}

function Wave({accent = false, play = 0, quiet = false}) {
  return <div className={`wave ${accent ? 'wave-accent' : ''}`}>
    {Array.from({length: 62}, (_, i) => {
      const signal = Math.abs(Math.sin(i * 1.39) * Math.cos(i * 0.19));
      const gap = i % 17 > 13 ? .22 : .92;
      const height = 9 + 83 * signal * gap * (quiet ? .68 : 1);
      return <i key={i} style={{height: height + '%', opacity: i / 62 <= play ? 1 : .43}} />;
    })}
  </div>;
}

function Compare() {
  const frame = useCurrentFrame();
  const reveal = progress(frame, 32, 64);
  return <Entrance className="compare panel">
    <div className="panel-top"><span>同一条口播</span><span>剪辑前后</span></div>
    <div className="compare-grid">
      <div className="compare-cell raw">
        <span className="small-label">粗剪</span>
        <div className="rough-lines"><b/><b/><b/></div>
        <Wave quiet play={.65}/>
      </div>
      <div className="compare-cell polished" style={{opacity: .25 + .75 * reveal}}>
        <span className="small-label light">包装后</span>
        <div className="polished-title">关键词<br/><em>跟着话走</em></div>
        <Wave accent play={progress(frame, 50, 125)}/>
      </div>
    </div>
    <div className="split-cursor" style={{transform: `translateY(${(1 - reveal) * -23}px)`, opacity: reveal}}>
      <span>↔</span>
    </div>
  </Entrance>;
}

function Flow({items = [], cues, focusStep}) {
  const frame = useCurrentFrame();
  const tiedToCue = cues.findLastIndex((start) => start <= frame);
  const step = Math.min(items.length - 1, focusStep ? focusStep - 1 : Math.max(0, tiedToCue));
  return <div className="flow-list">
    {items.map((item, i) => (
      <Entrance key={i} delay={8 + i * 8} className={`flow-row ${i === step ? 'selected' : ''}`}>
        <div className="step-no">{pad(i + 1)}</div>
        <div className="step-text"><strong>{item.title}</strong><span>{item.detail}</span></div>
        {item.tag && <span className="row-mark">{item.tag}</span>}
      </Entrance>
    ))}
  </div>;
}

function Timeline({items = [], length, cues}) {
  const frame = useCurrentFrame();
  const marks = items.map((item, i) => cues[item.atCue ? item.atCue - 1 : i] ??
    Math.floor(i / items.length * length));
  const active = Math.max(0, marks.findLastIndex((start) => start <= frame));
  const slotProgress = progress(frame, marks[active] ?? 0, marks[active + 1] ?? length);
  const position = .02 + .96 * (active + slotProgress) / Math.max(1, items.length);
  return <Entrance className="timeline panel">
    <div className="panel-top"><span>字幕与画面</span><span className="timecode">{pad(Math.floor(frame / 1800))}:{pad(Math.floor(frame / 30) % 60)}.{pad(frame % 30)}</span></div>
    <div className="timeline-body">
      <div className="ruler"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
      <div className="lane wave-lane"><Wave play={position}/></div>
      <div className="lane cue-lane">
        {items.map((item, i) => <span className={active === i ? 'active-cue' : ''} key={i}>{item.detail}</span>)}
      </div>
      <div className="playhead" style={{left: `${position * 100}%`}}><i/></div>
    </div>
    <div className="cue-text"><b>{pad(active + 1)}</b><strong>{items[active]?.title ?? '按字幕定位画面'}</strong></div>
  </Entrance>;
}

function Media({visual, style}) {
  if (/\.(png|jpe?g|webp)$/i.test(visual.file)) {
    return <Img className="media" src={staticFile(visual.file)} style={style} />;
  }
  return <OffthreadVideo className="media" src={staticFile(visual.file)} muted
    trimBefore={visual.trim ?? 0} style={style} />;
}

function Focus({visual, keyword = '关键选项'}) {
  const frame = useCurrentFrame();
  const zoom = progress(frame, 20, 61);
  const target = visual?.target ?? [.63, .49, .39, .18];
  const [x, y, w, h] = target;
  return <Entrance className="focus panel">
    <div className="panel-top"><span>{visual ? '操作录屏' : '操作示意'}</span><span>局部放大</span></div>
    <div className="focus-window">
      <div className="focus-source" style={{
        transformOrigin: `${x * 100}% ${y * 100}%`,
        transform: `scale(${1 + zoom * (visual ? .30 : .14)})`,
      }}>
        {visual ? <Media visual={visual}/> : (
          <div className="mock-screen">
            <div className="mock-head"><i/><i/><i/><span>预览与导出</span></div>
            <div className="mock-layout">
              <div className="mock-player"><span>▶</span><Wave play={.73}/></div>
              <div className="mock-options">
                <div className="option"><span>画面尺寸</span><b>1080P</b></div>
                <div className="option target"><span>{keyword}</span><b>✓</b></div>
                <div className="option"><span>帧率</span><b>30 FPS</b></div>
              </div>
            </div>
          </div>
        )}
        {visual && <div className="focus-box" style={{opacity: zoom,
          left: (x - w / 2) * 100 + '%', top: (y - h / 2) * 100 + '%',
          width: w * 100 + '%', height: h * 100 + '%'}}/>}
      </div>
      <div className="focus-tag" style={{opacity: zoom, transform: `translate(-${(1 - zoom) * 30}px)`}}>
        <i/>{keyword}
      </div>
    </div>
  </Entrance>;
}

function Intake({items = []}) {
  return <div className="files">
    {items.map((item, i) => (
      <Entrance className={`file-card file-${i % 2}`} delay={i * 11 + 4} key={i}>
        <span className="file-icon">{i % 2 ? '≡' : '▶'}</span>
        <strong>{item.title}</strong>
        <b>{item.detail}</b>
        {item.tag && <span className="file-tag">{item.tag}</span>}
      </Entrance>
    ))}
  </div>;
}

function Recap({items = []}) {
  const frame = useCurrentFrame();
  return <Entrance className="recap panel">
    <div className="panel-top"><span>出片检查</span><span>{items.length} 项</span></div>
    <div className="recap-items">
      {items.map((item, i) => {
        const checked = frame > 17 + i * 13;
        return <div key={i} className={`recap-row ${checked ? 'checked' : ''}`}>
          <span className="check">{checked ? '✓' : '·'}</span><strong>{item.title}</strong><span>{item.detail}</span>
        </div>;
      })}
    </div>
  </Entrance>;
}

function Cover({keyword, items = []}) {
  const frame = useCurrentFrame();
  return <Entrance className="cover-graphic panel">
    <div className="panel-top"><span>剪辑预览</span><span>口播包装</span></div>
    {keyword && <div className="cover-keyword">{keyword}</div>}
    <Wave accent play={progress(frame, 7, 140)}/>
    {items.length > 0 && <div className="cover-elements">{items.map((item, index) => (
      <span key={index}><b>{item.detail}</b>{item.title}</span>
    ))}</div>}
  </Entrance>;
}

function SceneVisual({scene, length, cues}) {
  const {type, visual, keyword, items} = scene;
  if (visual?.mode === 'presenter' || (visual && type !== 'focus')) {
    return <Entrance className="presenter panel">
      <Media visual={visual} style={{objectFit: visual.mode === 'presenter' ? 'cover' : 'contain',
        objectPosition: visual.position ?? 'center'}}/>
      {keyword && <div className="presenter-keyword">{keyword}</div>}
    </Entrance>;
  }
  switch (type) {
    case 'compare': return <Compare/>;
    case 'flow': return <Flow items={items} cues={cues} focusStep={scene.focusStep}/>;
    case 'timeline': return <Timeline items={items} length={length} cues={cues}/>;
    case 'focus': return <Focus visual={visual} keyword={keyword}/>;
    case 'intake': return <Intake items={items}/>;
    case 'recap': return <Recap items={items}/>;
    default: return <Cover keyword={keyword} items={items}/>;
  }
}

function Scene({scene, length, cues}) {
  return <div className={`scene scene-${scene.type}`}>
    <Entrance className="scene-heading" travel={24}>
      <div className="scene-label"><i/>{scene.label}</div>
      <h1>{scene.title.map((line, i) => <span key={i} className={i === 1 ? 'highlight' : ''}>{line}</span>)}</h1>
    </Entrance>
    <div className="visual"><SceneVisual scene={scene} length={length} cues={cues}/></div>
  </div>;
}

export function Episode({plan, showCaptions = true, showAudio = true}) {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const vertical = height > width;
  const caption = plan.captions.find(({from, to}) => from <= frame && frame < to);
  const current = plan.scenes.findLastIndex(({from}) => from <= frame);
  return <AbsoluteFill className={`episode ${vertical ? 'vertical' : 'horizontal'}`}>
    <div className="backdrop"/>
    <div className="header">
      <div className="brand"><span className="brand-icon"><i/><i/><i/></span><span>AI 剪辑实验室</span></div>
      <div className="episode-label"><b>{plan.edition}</b><span>{plan.name}</span></div>
    </div>
    {plan.scenes.map((scene, i) => {
      const length = (plan.scenes[i + 1]?.from ?? plan.frames) - scene.from;
      const cues = plan.captions.filter((cue) => cue.from >= scene.from && cue.from < scene.from + length)
        .map((cue) => cue.from - scene.from);
      return <Sequence from={scene.from} durationInFrames={length} name={scene.label} key={scene.from}>
        <Scene scene={scene} length={length} cues={cues}/>
      </Sequence>;
    })}
    <div className="footer">
      <div className="chapters" aria-label="章节进度">
        {plan.scenes.map((scene, i) => <div key={scene.from} style={{
          flex: (plan.scenes[i + 1]?.from ?? plan.frames) - scene.from,
        }}><i style={{width: Math.max(0, Math.min(1, (frame - scene.from + 1) /
          ((plan.scenes[i + 1]?.from ?? plan.frames) - scene.from))) * 100 + '%'}}/></div>)}
      </div>
      <div className="chapter-count">{pad(current + 1)} / {pad(plan.scenes.length)}</div>
    </div>
    {showCaptions && caption && <div className="caption"><span>{caption.text}</span></div>}
    {showAudio && <Html5Audio src={staticFile(plan.audio)}/>}
  </AbsoluteFill>;
}
