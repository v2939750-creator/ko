import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Order, Product } from '../types/store';
import {
  buildCatalogProductPayload,
  buildCustomerOrderPayload,
  buildUserProfilePayload,
  buildWishlistItemPayload,
  sanitizeSlugId,
} from './firebaseValidation';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface FirestoreWishlistItem {
  userId: string;
  productId: number;
  slug: string;
  name: string;
  sellingPrice: number;
  image: string;
}

export function subscribeFirebaseAuth(callback: (user: FirebaseUser | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await ensureUserProfileDoc(cred.user);
  return cred.user;
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfileDoc(user: FirebaseUser): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const payload = buildUserProfilePayload({
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'ZEVRN Member',
    email: user.email || '',
    photoURL: user.photoURL,
  });

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      await setDoc(
        ref,
        {
          ...payload,
          createdAt: existingData.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserWishlist(
  userId: string,
  onItems: (items: FirestoreWishlistItem[]) => void
): () => void {
  const path = `users/${userId}/wishlist`;
  const q = query(collection(db, 'users', userId, 'wishlist'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          userId: String(data.userId || userId),
          productId: Number(data.productId || 0),
          slug: String(data.slug || ''),
          name: String(data.name || ''),
          sellingPrice: Number(data.sellingPrice || 0),
          image: String(data.image || ''),
        };
      });
      onItems(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addWishlistItem(userId: string, product: Product): Promise<void> {
  const docId = String(product.id);
  const path = `users/${userId}/wishlist/${docId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'wishlist', docId), {
      ...buildWishlistItemPayload(userId, product),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeWishlistItem(userId: string, productId: number): Promise<void> {
  const docId = String(productId);
  const path = `users/${userId}/wishlist/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'wishlist', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncOrderToFirestore(userUid: string, order: Order): Promise<void> {
  const orderId = sanitizeSlugId(order.orderNumber, 40);
  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      ...buildCustomerOrderPayload(userUid, order),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncCatalogToFirestore(products: Product[]): Promise<number> {
  let count = 0;
  for (const product of products) {
    const docId = String(product.id);
    const path = `products/${docId}`;
    try {
      await setDoc(doc(db, 'products', docId), {
        ...buildCatalogProductPayload(product),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return count;
}
