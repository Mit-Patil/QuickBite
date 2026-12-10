import { useState } from 'react';
import { createPaymentMethod } from '../api/paymentService';
import { validatePayment } from '../utils/paymentValidation';

const EMPTY_FIELDS = {
  cardHolder: '', cardNumber: '', expiry: '', cvv: '', upiId: '', walletProvider: 'PAYTM',
};

function buildBody(method, f) {
  if (method === 'CARD') {
    return { type: 'CARD', cardHolder: f.cardHolder.trim(), cardNumber: f.cardNumber, expiry: f.expiry, cvv: f.cvv };
  }
  if (method === 'UPI') return { type: 'UPI', upiId: f.upiId.trim() };
  return { type: 'WALLET', walletProvider: f.walletProvider };
}

export default function usePaymentDetails(method) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [errors, setErrors] = useState({});

  function setField(name, value) {
    setFields((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  async function tokenize() {
    if (method === 'COD') return null;
    const found = validatePayment(method, fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      throw new Error('Please fix the highlighted payment details');
    }
    const response = await createPaymentMethod(buildBody(method, fields));
    return response.data.paymentMethodId;
  }

  return { fields, errors, setField, tokenize };
}