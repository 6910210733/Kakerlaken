import { useRef } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageShell } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';
import { act } from '../socket/client.ts';
import { useGame } from '../store/game.ts';
import { GamePage } from './GamePage.tsx';
import { LobbyPage } from './LobbyPage.tsx';

/** One address for lobby and game: the server's room status decides which one shows. */
export function RoomPage() {
  const t = useT();
  const navigate = useNavigate();
  const { code } = useParams();
  const { connection, room, game, playerId, dismissedGameId } = useGame();

  const leaving = useRef(false);
  if (leaving.current) return null;
  if (!room || !playerId) {
    return connection === 'online' ? <Navigate to={`/join/${code}`} replace /> : <PageShell title={t('loading')}>{null}</PageShell>;
  }
  if (room.code !== code) return <Navigate to={`/room/${room.code}`} replace />;

  const leave = async () => {
    if (!(await act('room:leave', {}))) return;
    leaving.current = true; // or the empty room would redirect to the join page first
    navigate('/');
    useGame.setState({ room: null, game: null, flights: [] });
  };
  if (game && (room.status === 'playing' || (room.status === 'finished' && dismissedGameId !== game.public.id))) {
    return <GamePage key={game.public.id} room={room} view={game} me={playerId} onLeave={leave} />;
  }
  if (room.status === 'playing') return <PageShell title={t('loading')}>{null}</PageShell>;
  return <LobbyPage room={room} me={playerId} onLeave={leave} />;
}
