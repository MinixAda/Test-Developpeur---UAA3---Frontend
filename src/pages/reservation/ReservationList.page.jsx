import { Suspense, use, useEffect, useRef, useState, useTransition } from 'react';
import { cancelReservation, getMyReservations } from '../../services/reservation.service.js';
import { toast } from 'sonner';

export default function ReservationListPage() {
  const [promise, setPromise] = useState(() => getMyReservations());

  const refreshReservations = () => {
    setPromise(getMyReservations());
  };

  return (
    <>
      <h2>Liste de mes reservations</h2>
      <Suspense fallback={<div>Chargement des réservations…</div>}>
        <ReservationListPageInner reservationPromise={promise} onCancel={refreshReservations} />
      </Suspense>
    </>
  );
}

function ReservationListPageInner({ reservationPromise, onCancel }) {
  const reservations = use(reservationPromise);
  const [isPending, startTransition] = useTransition();
  const isMounted = useRef(true);

  useEffect(() => {
    return () => { isMounted.current = false; };
  }, []);

  const handleCancel = async (id) => {
    try {
      // Appel API puis/et attente
      const response = await cancelReservation(id);

      // Si axios : response.status ; si fetch wrapper : adapter
      const status = response?.status ?? response?.statusCode ?? null;

      // Si 204 No Content, pas d'essait pour accéder à response.data
      let roomName = null;
      if (status === 204 || status === 202 || status === 200) {
        // si response.data existe, récupérer le nom de la salle
        roomName = response?.data?.room?.name ?? response?.room?.name ?? null;
      }

      startTransition(() => {
        // rafraîchissment de la liste
        onCancel();

        // message utilisateur : utiliser fallback si roomName absent
        const message = roomName
          ? `Réservation supprimée pour la salle ${roomName}`
          : `Réservation supprimée`;
        toast(message);
      });
    } catch (err) {
      console.error('Erreur annulation:', err);
      if (!isMounted.current) return;
      // message d'erreur lisible
      toast.error?.("Impossible d'annuler la réservation.");
    }
  };

  return (
    <ul className="reservation-list">
      {Array.isArray(reservations) && reservations.map(reservation => (
        <li key={reservation.id}>
          <p>{new Date(reservation.dateReserved).toLocaleDateString()}</p>
          <p>{reservation.name}</p>
          <p>{reservation.room?.name ?? '—'}</p>
          <button onClick={() => handleCancel(reservation.id)} disabled={isPending}>Annuler</button>
        </li>
      ))}
    </ul>
  );
}
