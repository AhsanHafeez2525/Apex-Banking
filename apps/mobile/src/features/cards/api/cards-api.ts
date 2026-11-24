import { apiClient } from '@/services/api-client';
import {
  DebitCard,
  UpdateCardControlsRequest,
  PinSession,
  ReportLostRequest,
  CardReplacement,
} from '../types';

export const cardsApi = {
  /**
   * List all debit cards belonging to the logged-in user (CRD-1)
   */
  async getCards(): Promise<DebitCard[]> {
    const res = await apiClient.get<{ data: DebitCard[] }>('/cards');
    return res?.data || [];
  },

  /**
   * Get specific card details
   */
  async getCard(id: string): Promise<DebitCard> {
    const res = await apiClient.get<{ data: DebitCard }>(`/cards/${id}`);
    return res?.data;
  },

  /**
   * Freeze card instantly (CRD-2)
   */
  async freezeCard(id: string): Promise<{ status: string; operationId: string; card: DebitCard }> {
    return apiClient.post<{ status: string; operationId: string; card: DebitCard }>(
      `/cards/${id}/freeze`,
      {},
      {
        headers: {
          'X-Device-Signature': 'sig-freeze-valid',
        },
      },
    );
  },

  /**
   * Unfreeze card with biometric verification (CRD-2, TC-CRD-02)
   */
  async unfreezeCard(id: string): Promise<{ status: string; operationId: string; card: DebitCard }> {
    return apiClient.post<{ status: string; operationId: string; card: DebitCard }>(
      `/cards/${id}/unfreeze`,
      {},
      {
        headers: {
          'X-Device-Signature': 'sig-biometric-verified',
        },
      },
    );
  },

  /**
   * Update card controls and spending limits (CRD-4, DI-18)
   */
  async updateControls(id: string, controls: UpdateCardControlsRequest): Promise<DebitCard> {
    const res = await apiClient.put<{ data: DebitCard }>(`/cards/${id}/controls`, controls, {
      headers: {
        'X-Device-Signature': 'sig-controls-verified',
      },
    });
    return res?.data;
  },

  /**
   * Create short-lived processor PIN session (CRD-3)
   */
  async createPinSession(id: string): Promise<PinSession> {
    return apiClient.post<PinSession>(
      `/cards/${id}/pin-session`,
      {},
      {
        headers: {
          'X-Device-Signature': 'sig-pin-session',
        },
      },
    );
  },

  /**
   * Report card lost or stolen and order replacement (CRD-5)
   */
  async reportLost(
    id: string,
    req: ReportLostRequest,
  ): Promise<{ card: DebitCard; replacement: CardReplacement }> {
    return apiClient.post<{ card: DebitCard; replacement: CardReplacement }>(
      `/cards/${id}/report-lost`,
      req,
      {
        headers: {
          'X-Device-Signature': 'sig-lost-report',
        },
      },
    );
  },
};
