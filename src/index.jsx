import { registerRoot, Composition, Still, staticFile } from 'remotion';
import { ProfilePic, YoutubeBanner, LogoMark, LogoWide, YoutubeBannerCosmic } from './Brand.jsx';
import { Horoscope, About, Tarot } from './formats.jsx';
import { Tarot2, Horoscope2 } from './formats2.jsx';
import { RankingCosmic } from './cosmic.jsx';
import { CatScare } from './CatScare.jsx';
import { TarotCosmic, HoroscopeCosmic } from './cosmic2.jsx';
import { AboutCosmic } from './cosmic3.jsx';
import { Portrait, PortraitCover } from './portrait.jsx';
import portraitV from '../public/portrait-test.json';
import portraitStory from '../stories/portrait-test-scorpio.json';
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
  <Composition id="Horoscope" component={Horoscope} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="About" component={About} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="Tarot" component={Tarot} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="Tarot2" component={Tarot2} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="Horoscope2" component={Horoscope2} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="RankingCosmic" component={RankingCosmic} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="TarotCosmic" component={TarotCosmic} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="HoroscopeCosmic" component={HoroscopeCosmic} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="AboutCosmic" component={AboutCosmic} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: jealousV, story: jealousStory, voice: 'jealous.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Composition id="Portrait" component={Portrait} durationInFrames={300} fps={FPS} width={1080} height={1920}
    defaultProps={{ v: portraitV, story: portraitStory, voice: 'portrait-test.wav' }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.v.duration * FPS) })} />
  <Still id="PortraitCover" component={PortraitCover} width={1080} height={1920} defaultProps={{ story: portraitStory }} />
  <Composition id="CatScare" component={CatScare} durationInFrames={600} fps={FPS} width={1080} height={1920} defaultProps={{ frames: 480 }} />
  <Still id="LogoMark" component={LogoMark} width={1080} height={1080} />
  <Still id="LogoWide" component={LogoWide} width={2000} height={620} />
  <Still id="ProfilePic" component={ProfilePic} width={1080} height={1080} />
  <Still id="YoutubeBannerCosmic" component={YoutubeBannerCosmic} width={2560} height={1440} />
  <Still id="YoutubeBanner" component={YoutubeBanner} width={2560} height={1440} />
  </>
);

registerRoot(Root);
