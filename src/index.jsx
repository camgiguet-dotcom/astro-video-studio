import { registerRoot, Composition, staticFile } from 'remotion';
import './fonts.js';
import { Ranking } from './Ranking.jsx';
import jealousV from '../public/jealous.json';
import jealousStory from '../stories/ranking-jealous.json';

const FPS = 30;

const Root = () => (
  <>
  <Composition
    id="RankingJealous"
    component={Ranking}
    durationInFrames={Math.ceil(jealousV.duration * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
  />
  {/* Composition générique : --props=out/props/<nom>.json  ({ v, story, voice }) */}
  <Composition
    id="Ranking"
    component={Ranking}
    durationInFrames={Math.ceil(jealousV.duration * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })}
  />
  </>
);

registerRoot(Root);
