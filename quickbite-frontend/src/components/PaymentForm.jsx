import Input from './Input';
import Select from './Select';
import ErrorMessage from './ErrorMessage';
import { formatCardNumber, formatExpiry, digitsOnly } from '../utils/paymentValidation';
import styles from './PaymentForm.module.css';

const WALLETS = [
  { value: 'PAYTM', label: 'Paytm' },
  { value: 'PHONEPE', label: 'PhonePe' },
  { value: 'AMAZONPAY', label: 'Amazon Pay' },
  { value: 'MOBIKWIK', label: 'MobiKwik' },
];

function Field({ error, children }) {
  return (
    <div className={styles.group}>
      {children}
      <ErrorMessage message={error} />
    </div>
  );
}

function TestValues() {
  return (
    <details className={styles.demo}>
      <summary>Demo mode: test values</summary>
      <ul>
        <li>Card success: <code>4111 1111 1111 1111</code>, any future expiry, any 3-digit CVV</li>
        <li>Card declined: <code>4000 0000 0000 0002</code></li>
        <li>Insufficient funds: <code>4000 0000 0000 9995</code></li>
        <li>UPI success: <code>success@razorpay</code></li>
        <li>UPI declined: <code>failure@razorpay</code></li>
      </ul>
    </details>
  );
}

function PaymentForm({ method, fields, errors, onFieldChange }) {
  return (
    <div className={styles.form}>
      {method === 'CARD' && (
        <>
          <Field error={errors.cardHolder}>
            <Input label="Name on card" name="cardHolder" value={fields.cardHolder}
              onChange={(e) => onFieldChange('cardHolder', e.target.value)} />
          </Field>
          <Field error={errors.cardNumber}>
            <Input label="Card number" name="cardNumber" value={fields.cardNumber}
              onChange={(e) => onFieldChange('cardNumber', formatCardNumber(e.target.value))} />
          </Field>
          <div className={styles.row}>
            <Field error={errors.expiry}>
              <Input label="Expiry (MM/YY)" name="expiry" value={fields.expiry}
                onChange={(e) => onFieldChange('expiry', formatExpiry(e.target.value))} />
            </Field>
            <Field error={errors.cvv}>
              <Input label="CVV" name="cvv" type="password" value={fields.cvv}
                onChange={(e) => onFieldChange('cvv', digitsOnly(e.target.value).slice(0, 3))} />
            </Field>
          </div>
        </>
      )}

      {method === 'UPI' && (
        <Field error={errors.upiId}>
          <Input label="UPI ID" name="upiId" value={fields.upiId}
            onChange={(e) => onFieldChange('upiId', e.target.value)} />
        </Field>
      )}

      {method === 'WALLET' && (
        <Field>
          <Select label="Wallet" name="walletProvider" value={fields.walletProvider}
            onChange={(e) => onFieldChange('walletProvider', e.target.value)} options={WALLETS} />
        </Field>
      )}

      <p className={styles.note}>🔒 Payments are simulated, so no real money moves.</p>
      <TestValues />
    </div>
  );
}

export default PaymentForm;