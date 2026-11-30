import api from '../axios';

export async function contactOwner(payload: {
  innovationId: string;
  name: string;
  email: string;
  message: string;
}): Promise<void> {
  await api.post('/collaborations', payload);
}
