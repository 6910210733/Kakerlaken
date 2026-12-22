import type { PublicSeat } from '@kakerlaken/shared';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { audio } from '../../audio/AudioManager.ts';
import { endFlight, useGame, type Flight } from '../../store/game.ts';
import { useMotionOn } from '../../store/settings.ts';
import { CardBack, CardFace } from '../Card.tsx';
import { anchorPoint } from './anchors.ts';

const W = 84;
const H = (W * 7) / 5;

function FlyingCard({ flight }: { flight: Flight }) {
  // Measured once, at take-off.
  const [path] = useState(() => [flight.from, flight.to, ...(flight.thenCenter ? ['center'] : [])].map(anchorPoint));
  const complete = path.every((p) => p !== null);
  useEffect(() => { if (!complete) endFlight(flight.id); }, [complete, flight.id]);
  if (!complete) return null;
  const [a, b, c] = path as { x: number; y: number }[];
  const stops = c ? [a!, b!, b!, c] : [a!, b!];
  return (
    <motion.div className="drop-shadow-card absolute left-0 top-0" style={{ width: W, height: H }}
      initial={{ x: a!.x - W / 2, y: a!.y - H / 2, scale: 0.6, opacity: 0 }}
      animate={{
        x: stops.map((p) => p.x - W / 2), y: stops.map((p) => p.y - H / 2),
        scale: c ? [0.6, 0.8, 0.8, 1.15] : [1.15, 0.45], opacity: c ? [1, 1, 1, 1] : [1, 0.9], rotate: c ? [-14, 8, 8, 0] : [0, 10],
      }}
      transition={{ duration: c ? 1.25 : 0.6, times: c ? [0, 0.48, 0.62, 1] : undefined, delay: flight.delay ?? 0, ease: 'easeInOut' }}
      onAnimationComplete={() => endFlight(flight.id)}>
      {flight.card ? <CardFace creature={flight.card.creature} /> : <CardBack />}
    </motion.div>
  );
}

function Deal({ seats, onDone }: { seats: PublicSeat[]; onDone: () => void }) {
  const [plan, setPlan] = useState<{ x: number; y: number }[]>([]);
  const center = anchorPoint('center');
  useEffect(() => {
    setPlan([0, 1, 2].flatMap(() => seats.map((s) => anchorPoint(s.playerId))).filter((p) => p !== null));
    const sounds = Array.from({ length: 8 }, (_, i) => setTimeout(() => audio.play('deal'), 900 + i * 110));
    const end = setTimeout(onDone, 2400);
    return () => { sounds.forEach(clearTimeout); clearTimeout(end); };
    // Runs once per deal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!center) return null;
  const at = { left: center.x - W / 2, top: center.y - H / 2, width: W, height: H };
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <motion.div key={`s${i}`} className="drop-shadow-card absolute" style={at} initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 1, 0], x: [0, i % 2 ? 46 : -46, 0, i % 2 ? -30 : 30, i * 1.5], rotate: [0, i % 2 ? 9 : -9, 0, i % 2 ? -5 : 5, 0] }}
          transition={{ duration: 1.9, times: [0, 0.15, 0.27, 0.38, 1], ease: 'easeInOut' }}><CardBack /></motion.div>
      ))}
      {plan.map((p, i) => (
        <motion.div key={i} className="drop-shadow-card absolute" style={at} initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0], x: [0, 0, p.x - center.x], y: [0, 0, p.y - center.y], rotate: [0, 0, 200], scale: [1, 1, 0.45] }}
          transition={{ duration: 0.55, times: [0, 0.05, 1], delay: 0.85 + (i * 0.9) / plan.length, ease: 'easeOut' }}><CardBack /></motion.div>
      ))}
    </>
  );
}

/** Cards in motion, above everything and never in the way of a click. */
export function FlightLayer({ gameId, seats }: { gameId: string; seats: PublicSeat[] }) {
  const { flights, dealingGameId } = useGame();
  const moving = useMotionOn();
  const stop = () => useGame.setState({ dealingGameId: null });
  useEffect(() => {
    if (moving) return;
    flights.forEach((f) => endFlight(f.id));
    if (dealingGameId) stop();
  }, [flights, moving, dealingGameId]);
  if (!moving) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {flights.map((f) => <FlyingCard key={f.id} flight={f} />)}
      {dealingGameId === gameId && <Deal key={gameId} seats={seats} onDone={stop} />}
    </div>
  );
}
