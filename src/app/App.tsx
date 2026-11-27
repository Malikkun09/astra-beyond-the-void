import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { GameApplication } from './GameApplication';

export default function App() {
  return (
    <ErrorBoundary>
      <GameApplication />
    </ErrorBoundary>
  );
}
