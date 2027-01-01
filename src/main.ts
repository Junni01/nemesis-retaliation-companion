// Later files override earlier ones.
import './styles/base.css';
import './styles/tablet.css';
import './styles/polish.css';
import './styles/terminal.css';
import './styles/crt.css';
import './styles/screens.css';
import './styles/stage.css';
import './styles/events.css';
import './styles/map.css';
import './styles/console.css';
import './styles/pixels.css';
import './styles/reversed.css';
import './offline';
import './app';
import { still } from './ui/effects';
import { startRadar } from './ui/radar';

startRadar(() => !still());
