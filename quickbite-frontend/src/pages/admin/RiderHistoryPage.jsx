import { useEffect, useState } from 'react';
import DeliveryHistory from '../../components/DeliveryHistory';
import Select from '../../components/Select';
import ErrorMessage from '../../components/ErrorMessage';
import { getAdminPartners, getAdminDeliveryHistory } from '../../api/deliveryService';
import { shortPartnerId } from '../../utils/format';
import useUserNames from '../../hooks/useUserNames';
import adminStyles from './Admin.module.css';

const ALL_RIDERS = '';

function RiderHistoryPage() {
  const [partners, setPartners] = useState([]);
  const [partnerId, setPartnerId] = useState(ALL_RIDERS);
  const [error, setError] = useState('');
  const names = useUserNames(partners.map((p) => p.partnerId));

  useEffect(() => {
    getAdminPartners()
      .then((response) => setPartners(response.data))
      .catch((err) => setError(err.message));
  }, []);

  const options = [
    { value: ALL_RIDERS, label: 'All riders' },
    ...partners.map((p) => ({
      value: p.partnerId,
      label: `${names[p.partnerId] ?? shortPartnerId(p.partnerId)} · ${p.deliveries} deliveries`,
    })),
  ];

  return (
    <div className={adminStyles.page}>
      <h1 className={adminStyles.title}>Rider history</h1>
      <div className={adminStyles.filter}>
        <Select label="Rider" name="rider" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} options={options} />
      </div>
      <ErrorMessage message={error} />
      <DeliveryHistory
        key={partnerId}
        title={null}
        fetchHistory={(query) => getAdminDeliveryHistory({ ...query, partnerId: partnerId || undefined })}
      />
    </div>
  );
}

export default RiderHistoryPage;