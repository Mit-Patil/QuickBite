import Input from './Input';
import Select from './Select';
import { formatCardNumber, formatExpiry, digitsOnly } from '../utils/paymentValidation';
import ErrorMessage from './ErrorMessage';

const WALLETS = [
  { value: 'PAYTM', label: 'Paytm' },
  { value: 'PHONEPE', label: 'PhonePe' },
  { value: 'AMAZONPAY', label: 'Amazon Pay' },
  { value: 'MOBIKWIK', label: 'MobiKwik' },
];

function TestValues() {
  return (
    <details>
      <summary>Demo mode: test values</summary>
      <ul>
        <li>Card success: 4111 1111 1111 1111, any future expiry, any 3-digit CVV</li>
        <li>Card declined: 4000 0000 0000 0002</li>
        <li>Card insufficient funds: 4000 0000 0000 9995</li>
        <li>UPI success: success@razorpay</li>
        <li>UPI declined: failure@razorpay</li>
      </ul>
    </details>
  );
}

function PaymentForm({ method, fields, errors, onFieldChange }) {
  return (
    <div>
      {method === 'CARD' && (
        <>
          <Input
            label="Name on card"
            name="cardHolder"
            value={fields.cardHolder}
            onChange={(e) => onFieldChange('cardHolder', e.target.value)}
          />
          <ErrorMessage message={errors.cardHolder} />

          <Input
            label="Card number"
            name="cardNumber"
            value={fields.cardNumber}
            onChange={(e) => onFieldChange('cardNumber', formatCardNumber(e.target.value))}
          />
          <ErrorMessage message={errors.cardNumber} />

          <Input
            label="Expiry (MM/YY)"
            name="expiry"
            value={fields.expiry}
            onChange={(e) => onFieldChange('expiry', formatExpiry(e.target.value))}
          />
          <ErrorMessage message={errors.expiry} />

          <Input
            label="CVV"
            name="cvv"
            type="password"
            value={fields.cvv}
            onChange={(e) => onFieldChange('cvv', digitsOnly(e.target.value).slice(0, 3))}
          />
          <ErrorMessage message={errors.cvv} />
        </>
      )}

      {method === 'UPI' && (
        <>
          <Input
            label="UPI ID"
            name="upiId"
            value={fields.upiId}
            onChange={(e) => onFieldChange('upiId', e.target.value)}
          />
          <ErrorMessage message={errors.upiId} />
        </>
      )}

      {method === 'WALLET' && (
        <Select
          label="Wallet"
          name="walletProvider"
          value={fields.walletProvider}
          onChange={(e) => onFieldChange('walletProvider', e.target.value)}
          options={WALLETS}
        />
      )}

      <p>Payments are simulated, so no real money moves.</p>
      <TestValues />
    </div>
  );
}

export default PaymentForm;