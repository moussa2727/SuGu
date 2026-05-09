'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Truck,
  CreditCard,
  Smartphone,
  Check,
  Plus,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCart } from '@/hooks/useCart';
import { useOrder } from '@/hooks/useOrder';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

// Enums identiques au backend
enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  TRANSFER = 'TRANSFER',
}

enum PaymentProvider {
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',
  STRIPE = 'STRIPE',
  BANK_TRANSFER = 'BANK_TRANSFER',
}

interface Address {
  id: string;
  label: string;
  address: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { cart, isLoading: cartLoading, fetchCart, clearCart } = useCart();
  const { createOrder, isLoading: orderLoading } = useOrder();

  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>(PaymentMethod.CASH);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider>(
    PaymentProvider.CASH_ON_DELIVERY
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Domicile',
    address: '',
    city: '',
    postalCode: '',
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isLoading = cartLoading || orderLoading;
  const hasItems = cart && cart.items && cart.items.length > 0;

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push('/auth/connexion');
      return;
    }
    fetchCart();

    const savedAddresses = localStorage.getItem('userAddresses');
    if (savedAddresses) {
      const parsed = JSON.parse(savedAddresses);
      setAddresses(parsed);
      if (parsed.length > 0) {
        const defaultAddr =
          parsed.find((a: Address) => a.isDefault) || parsed[0];
        setSelectedAddressId(defaultAddr.id);
      }
    }
  }, [user, isAuthenticated, fetchCart, router]);

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  const handleAddAddress = () => {
    if (!newAddress.address || !newAddress.city || !newAddress.postalCode) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    const address: Address = {
      id: Date.now().toString(),
      ...newAddress,
      isDefault: addresses.length === 0,
    };

    const updatedAddresses = [...addresses, address];
    setAddresses(updatedAddresses);
    localStorage.setItem('userAddresses', JSON.stringify(updatedAddresses));
    setSelectedAddressId(address.id);
    setNewAddress({ label: 'Domicile', address: '', city: '', postalCode: '' });
    setIsAddingAddress(false);
  };

  const handlePlaceOrder = async () => {
    if (!hasItems) {
      router.push('/cart');
      return;
    }

    if (!selectedAddressId) {
      alert('Veuillez sélectionner ou ajouter une adresse de livraison');
      return;
    }

    if (!user) {
      alert('Veuillez vous connecter');
      router.push('/auth/connexion');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Préparer les données selon le DTO CreateOrderDto du backend
      const orderData = {
        clientId: user.id,
        clientName: `${user.firstName} ${user.lastName}`.trim() || 'Client',
        clientPhone: user.phone || '',
        clientEmail: user.email,
        shippingCost: 0,
        discount: 0,
        notes: `Adresse: ${selectedAddress?.address}, ${selectedAddress?.city}, ${selectedAddress?.postalCode}`,
        orderStatus: 'PENDING' as const,
        paymentStatus: selectedPaymentMethod === PaymentMethod.CASH ? 'PENDING' as const : 'PENDING' as const,
        items: cart!.items.map(item => ({
          productId: item.productId,
          productName: item.productName,
          unitPrice: item.currentPrice,
          quantity: item.quantity,
        })),
      };

      const result = await createOrder(orderData);

      if (!result) {
        setError('Erreur lors de la création de la commande');
        setIsProcessing(false);
        return;
      }

      // Vider le panier après commande réussie
      await clearCart();

      // Rediriger vers la page de la commande
      router.push(`/orders/${result.id}`);

    } catch (err) {
      console.error('Checkout error:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la commande');
      setIsProcessing(false);
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  if (isLoading && !cart) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='animate-pulse space-y-4'>
            <div className='h-8 bg-gray-200 rounded w-1/4' />
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
              <div className='lg:col-span-2 space-y-4'>
                <div className='h-64 bg-gray-200 rounded-xl' />
                <div className='h-64 bg-gray-200 rounded-xl' />
              </div>
              <div className='h-96 bg-gray-200 rounded-xl' />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <h1 className='text-xl font-semibold text-gray-900 mb-2'>
            Votre panier est vide
          </h1>
          <p className='text-gray-500 mb-4'>
            Ajoutez des produits avant de passer commande.
          </p>
          <Button onClick={() => router.push('/products')}>
            Voir les produits
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='flex items-center gap-4 mb-8'>
          <button
            onClick={() => router.back()}
            className='text-gray-500 hover:text-gray-700'
          >
            <ChevronLeft className='h-5 w-5' />
          </button>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>
              Finaliser la commande
            </h1>
            <p className='text-sm text-gray-500'>
              {cart?.totalItems} article{cart?.totalItems !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
          {/* Left Column - Forms */}
          <div className='lg:col-span-2 space-y-6'>
            {/* Shipping Address */}
            <Card className='p-6 border-gray-100'>
              <h2 className='font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <Truck className='h-5 w-5' />
                Adresse de livraison
              </h2>

              {addresses.length > 0 && (
                <div className='space-y-4 mb-4'>
                  <div>
                    <Label>Sélectionner une adresse</Label>
                    <Select
                      value={selectedAddressId}
                      onValueChange={setSelectedAddressId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder='Choisir une adresse' />
                      </SelectTrigger>
                      <SelectContent>
                        {addresses.map(address => (
                          <SelectItem key={address.id} value={address.id}>
                            {address.label} - {address.address}, {address.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedAddress && (
                    <div className='p-4 bg-gray-50 rounded-xl'>
                      <div className='flex items-start gap-3'>
                        <MapPin className='h-5 w-5 text-gray-400 mt-0.5' />
                        <div>
                          <p className='font-medium text-gray-900'>
                            {selectedAddress.label}
                          </p>
                          <p className='text-sm text-gray-600'>
                            {selectedAddress.address}
                          </p>
                          <p className='text-sm text-gray-600'>
                            {selectedAddress.city}, {selectedAddress.postalCode}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Button
                variant='outline'
                size='sm'
                onClick={() => setIsAddingAddress(!isAddingAddress)}
                className='w-full'
              >
                <Plus className='h-4 w-4 mr-2' />
                {isAddingAddress ? 'Annuler' : 'Ajouter une nouvelle adresse'}
              </Button>

              {isAddingAddress && (
                <div className='mt-4 p-4 bg-gray-50 rounded-xl space-y-4'>
                  <div className='space-y-2'>
                    <Label htmlFor='label'>Libellé</Label>
                    <Input
                      id='label'
                      value={newAddress.label}
                      onChange={e =>
                        setNewAddress({ ...newAddress, label: e.target.value })
                      }
                      placeholder='Domicile, Travail...'
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='address'>Adresse</Label>
                    <Input
                      id='address'
                      value={newAddress.address}
                      onChange={e =>
                        setNewAddress({
                          ...newAddress,
                          address: e.target.value,
                        })
                      }
                      placeholder='123 Rue Example'
                    />
                  </div>
                  <div className='grid grid-cols-2 gap-4'>
                    <div className='space-y-2'>
                      <Label htmlFor='city'>Ville</Label>
                      <Input
                        id='city'
                        value={newAddress.city}
                        onChange={e =>
                          setNewAddress({ ...newAddress, city: e.target.value })
                        }
                        placeholder='Casablanca'
                      />
                    </div>
                    <div className='space-y-2'>
                      <Label htmlFor='postalCode'>Code postal</Label>
                      <Input
                        id='postalCode'
                        value={newAddress.postalCode}
                        onChange={e =>
                          setNewAddress({
                            ...newAddress,
                            postalCode: e.target.value,
                          })
                        }
                        placeholder='20000'
                      />
                    </div>
                  </div>
                  <Button
                    size='sm'
                    className='w-full'
                    onClick={handleAddAddress}
                  >
                    Ajouter l'adresse
                  </Button>
                </div>
              )}
            </Card>

            {/* Payment Method */}
            <Card className='p-6 border-gray-100'>
              <h2 className='font-semibold text-gray-900 mb-4 flex items-center gap-2'>
                <CreditCard className='h-5 w-5' />
                Mode de paiement
              </h2>
              <div className='space-y-3'>
                <button
                  onClick={() => {
                    setSelectedPaymentMethod(PaymentMethod.CASH);
                    setSelectedProvider(PaymentProvider.CASH_ON_DELIVERY);
                  }}
                  className={cn(
                    'w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all',
                    selectedPaymentMethod === PaymentMethod.CASH
                      ? 'border-gray-900 bg-gray-50'
                      : 'border-gray-100 hover:border-gray-200'
                  )}
                >
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center',
                      selectedPaymentMethod === PaymentMethod.CASH
                        ? 'border-gray-900 bg-gray-900'
                        : 'border-gray-300'
                    )}
                  >
                    {selectedPaymentMethod === PaymentMethod.CASH && (
                      <Check className='h-3 w-3 text-white' />
                    )}
                  </div>
                  <div className='flex-1 text-left'>
                    <p className='font-medium text-gray-900'>
                      Paiement à la livraison
                    </p>
                    <p className='text-sm text-gray-500'>
                      Payez à la réception de votre commande
                    </p>
                  </div>
                  <Truck className='h-5 w-5 text-gray-400' />
                </button>

                <button
                  onClick={() => {
                    setSelectedPaymentMethod(PaymentMethod.CARD);
                    setSelectedProvider(PaymentProvider.STRIPE);
                  }}
                  className={cn(
                    'w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all',
                    selectedPaymentMethod === PaymentMethod.CARD
                      ? 'border-gray-900 bg-gray-50'
                      : 'border-gray-100 hover:border-gray-200'
                  )}
                >
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center',
                      selectedPaymentMethod === PaymentMethod.CARD
                        ? 'border-gray-900 bg-gray-900'
                        : 'border-gray-300'
                    )}
                  >
                    {selectedPaymentMethod === PaymentMethod.CARD && (
                      <Check className='h-3 w-3 text-white' />
                    )}
                  </div>
                  <div className='flex-1 text-left'>
                    <p className='font-medium text-gray-900'>Carte bancaire</p>
                    <p className='text-sm text-gray-500'>
                      Visa, Mastercard, etc.
                    </p>
                  </div>
                  <CreditCard className='h-5 w-5 text-gray-400' />
                </button>

                <button
                  onClick={() => {
                    setSelectedPaymentMethod(PaymentMethod.TRANSFER);
                    setSelectedProvider(PaymentProvider.BANK_TRANSFER);
                  }}
                  className={cn(
                    'w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all',
                    selectedPaymentMethod === PaymentMethod.TRANSFER
                      ? 'border-gray-900 bg-gray-50'
                      : 'border-gray-100 hover:border-gray-200'
                  )}
                >
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center',
                      selectedPaymentMethod === PaymentMethod.TRANSFER
                        ? 'border-gray-900 bg-gray-900'
                        : 'border-gray-300'
                    )}
                  >
                    {selectedPaymentMethod === PaymentMethod.TRANSFER && (
                      <Check className='h-3 w-3 text-white' />
                    )}
                  </div>
                  <div className='flex-1 text-left'>
                    <p className='font-medium text-gray-900'>
                      Virement bancaire
                    </p>
                    <p className='text-sm text-gray-500'>
                      Transfert direct depuis votre banque
                    </p>
                  </div>
                  <Smartphone className='h-5 w-5 text-gray-400' />
                </button>
              </div>
            </Card>
          </div>

          {/* Right Column - Order Summary */}
          <div className='lg:col-span-1'>
            <div className='lg:sticky lg:top-24 space-y-6'>
              <Card className='p-6 border-gray-100'>
                <h2 className='font-semibold text-gray-900 mb-4'>
                  Récapitulatif
                </h2>

                <div className='space-y-3 mb-6'>
                  {cart?.items.map(item => (
                    <div key={item.id} className='flex items-center gap-3'>
                      <div className='w-12 h-12 bg-gray-50 rounded-lg overflow-hidden shrink-0'>
                        {item.productImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <div className='w-full h-full flex items-center justify-center'>
                            <span className='text-lg opacity-30'>📦</span>
                          </div>
                        )}
                      </div>
                      <div className='flex-1 min-w-0'>
                        <p className='text-sm font-medium text-gray-900 truncate'>
                          {item.productName}
                        </p>
                        <p className='text-xs text-gray-500'>
                          Qté: {item.quantity}
                        </p>
                      </div>
                      <p className='text-sm font-medium text-gray-900'>
                        {item.subtotal.toFixed(2)} €
                      </p>
                    </div>
                  ))}
                </div>

                <div className='space-y-2 border-t border-gray-100 pt-4'>
                  <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Sous-total</span>
                    <span className='font-medium text-gray-900'>
                      {cart?.totalAmount.toFixed(2)} €
                    </span>
                  </div>
                  <div className='flex justify-between text-sm'>
                    <span className='text-gray-500'>Livraison</span>
                    <span className='font-medium text-green-600'>Offerte</span>
                  </div>
                  <div className='flex justify-between text-lg font-semibold pt-2 border-t border-gray-100'>
                    <span className='text-gray-900'>Total</span>
                    <span className='text-gray-900'>
                      {cart?.totalAmount.toFixed(2)} €
                    </span>
                  </div>
                </div>
              </Card>

              {error && (
                <div className='p-4 bg-red-50 text-red-700 rounded-xl text-sm'>
                  {error}
                </div>
              )}

              <Button
                size='lg'
                className='w-full bg-gray-900 hover:bg-gray-800'
                onClick={handlePlaceOrder}
                disabled={isProcessing || isLoading}
              >
                {isProcessing ? 'Traitement...' : 'Confirmer la commande'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}