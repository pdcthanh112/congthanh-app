import axiosInstance from '@/config/axiosConfig';
import type { Consent, PrivacyRequest } from '@/models/types';
import type { ConsentPurpose, ConsentSource, PrivacyRequestType } from '@/utils/constants/enum';

type Envelope<T> = { data: T };

/** Lựa chọn chia sẻ dữ liệu hiện hành của khách (gồm giá trị mặc định cho mục chưa chọn). */
export const getMyConsents = async (): Promise<Consent[]> => (await axiosInstance.get<Envelope<Consent[]>>('privacy/consents')).data.data;

export const setConsent = async (purpose: ConsentPurpose, granted: boolean, source: ConsentSource): Promise<Consent> =>
  (await axiosInstance.put<Envelope<Consent>>(`privacy/consents/${purpose}`, { granted, source })).data.data;

export const getMyPrivacyRequests = async (): Promise<PrivacyRequest[]> => (await axiosInstance.get<Envelope<PrivacyRequest[] | null>>('privacy/requests')).data.data ?? [];

/** Mở yêu cầu tải dữ liệu (ACCESS) hoặc xoá tài khoản và dữ liệu (DELETE); mỗi loại chỉ một yêu cầu đang xử lý. */
export const openPrivacyRequest = async (type: PrivacyRequestType, email: string): Promise<PrivacyRequest> =>
  (await axiosInstance.post<Envelope<PrivacyRequest>>('privacy/requests', { type, email })).data.data;
