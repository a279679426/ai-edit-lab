import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Episode} from './episode.jsx';
import first from '../plans/demo-01.json';
import second from '../plans/demo-02.json';

function Root() {
  const compositions = [
    ['Demo01', first, 1920, 1080],
    ['Demo02', second, 1920, 1080],
    ['Demo01Vertical', first, 1080, 1920],
    ['Demo02Vertical', second, 1080, 1920],
    ['Custom', first, 1920, 1080],
    ['CustomVertical', first, 1080, 1920],
  ];
  return compositions.map(([id, plan, width, height]) => (
    <Composition key={id} id={id} component={Episode} fps={30} width={width} height={height}
      durationInFrames={plan.frames}
      defaultProps={{plan, showCaptions: true, showAudio: true}}
      calculateMetadata={({props}) => ({durationInFrames: props.plan.frames})} />
  ));
}

registerRoot(Root);
