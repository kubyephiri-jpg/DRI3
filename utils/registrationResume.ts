import { doc, getDoc } from 'firebase/firestore';
import { firestore } from '@/config/firebase';
import { readVerificationStatus } from '@/utils/verification';

export type DriverRoute = { path: string; draft: any | null };

function isCyclist(d: any) {
  return d?.role === 'cyclist' || d?.vehicleCategory === 'bicycle' || d?.vehicle?.vehicleCategory === 'bicycle';
}

/** Where should this signed-in driver be? Reads drivers/{uid} and decides. */
export async function resolveDriverRoute(uid: string): Promise<DriverRoute> {
  const snap = await getDoc(doc(firestore, 'drivers', uid));
  if (!snap.exists()) return { path: '/dashboard', draft: null };
  const d = snap.data();
  const status = readVerificationStatus(d);
  if (status === 'approved') return { path: '/dashboard', draft: d };
  if (status === 'rejected') return { path: '/application-rejected', draft: d };
  if (d.registrationCompleted === true) return { path: '/application-submitted', draft: d };

  // Unfinished registration: continue at the step AFTER the last one that was saved.
  const step = Number(d.registrationStep || 1);
  const cyc = isCyclist(d);
  let path = '/step2';
  if (step >= 7) path = '/application-submitted';
  else if (step === 6) path = '/chooseLocation';
  else if (step === 5) path = '/vehicle-information';
  else if (step === 4) path = '/ridesDelivery';
  else if (step === 3) path = cyc ? '/cyclist-step' : '/license-step';
  else if (step === 2) path = cyc ? '/cyclist-step' : '/id-step';
  return { path, draft: d };
}

/** Puts what the driver already saved back into the registration context so the next pages have it. */
export function draftToContext(uid: string, d: any): any {
  return {
    uid,
    email: d?.email || '',
    phone: d?.phone || '',
    role: isCyclist(d) ? 'cyclist' : d?.role || '',
    vehicleCategory: d?.vehicleCategory || d?.vehicle?.vehicleCategory || '',
    profile: {
      firstName: d?.profile?.firstName || '',
      lastName: d?.profile?.lastName || '',
      dob: d?.profile?.dob || '',
      profilePicture: d?.profile?.profilePicture || '',
    },
    license: {
      number: d?.documents?.licenseNumber || '',
      expiry: d?.documents?.licenseExpiry || '',
      licenseImage: d?.documents?.licenseImage || '',
      selfieWithLicense: d?.documents?.selfieWithLicense || '',
    },
    idCard: { idNumber: d?.documents?.idNumber || '', idImage: d?.documents?.idFront || '' },
    vehicle: {
      type: d?.vehicle?.type || '',
      brand: d?.vehicle?.brand || '',
      model: d?.vehicle?.model || '',
      productionYear: d?.vehicle?.productionYear || '',
      color: d?.vehicle?.color || '',
      plateNumber: d?.vehicle?.plateNumber || '',
      registrationCertificate: d?.vehicle?.registrationCertificate || '',
      carImage: d?.vehicle?.carImage || '',
    },
  };
}
