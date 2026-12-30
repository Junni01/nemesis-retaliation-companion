import { automaticDevelopment } from './game/bag';
import { persist, s, unreadable } from './game/state';
import { gyroWanted, resumeDiagramGyro } from './ui/diagram';
import { render } from './ui/render';
import './ui/menu';
import './actions';

if (s.phase === 3) {
  if (s.result?.type === 'Bag development' || s.resolutionStack.some((f) => f.result?.type === 'Bag development'))
    s.bagDevelopmentRound = s.round;
  else if (!s.result) automaticDevelopment();
}

if (s.page === 'tokenmode' || s.page === 'queendraw') s.page = 'home';

if (!unreadable) persist();

render();

if (gyroWanted) resumeDiagramGyro();
