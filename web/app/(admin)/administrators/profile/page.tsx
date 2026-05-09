'use client';

import { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Camera,
  Save,
  Shield,
  AlertCircle,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useUsers } from '@/hooks/useUsers';
import { updateProfileSchema } from '@/validators/user.validator';
import { toast } from 'sonner';
import { z } from 'zod';

type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;

interface ProfileFormData extends UpdateProfileFormData {
  email?: string;
  confirmPassword?: string;
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { 
    updateAdminProfile, 
    isLoading: usersLoading, 
    error: usersError,
    clearError 
  } = useUsers();

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [profileData, setProfileData] = useState<ProfileFormData>({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        email: user.email || '',
        confirmPassword: '',
      });
      setProfileImage(user.avatarUrl || null);
    }
  }, [user]);

  const validateForm = (): boolean => {
    try {
      // Construire l'objet à valider avec seulement les champs du schéma
      const dataToValidate: UpdateProfileFormData = {};
      
      if (profileData.firstName) dataToValidate.firstName = profileData.firstName;
      if (profileData.lastName) dataToValidate.lastName = profileData.lastName;
      if (profileData.phone) dataToValidate.phone = profileData.phone;
      
      updateProfileSchema.parse(dataToValidate);
      
      // Vérification manuelle de la confirmation du mot de passe
      if (profileData.confirmPassword && profileData.confirmPassword !== profileData.confirmPassword) {
        setFieldErrors(prev => ({
          ...prev,
          confirmPassword: 'Les mots de passe ne correspondent pas'
        }));
        return false;
      }
      
      setFieldErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
          error.issues.forEach((issue) => {
            const path = issue.path[0] as string;
            if (path) {
              errors[path] = issue.message;
            }
          });
        setFieldErrors(errors);
      }
      return false;
    }
  };

  const handleSaveProfile = async () => {
    if (!user) {
      toast.error('Utilisateur non authentifié');
      return;
    }

    if (!validateForm()) {
      toast.error('Veuillez corriger les erreurs dans le formulaire');
      return;
    }

    setIsLoading(true);
    clearError();

    try {
      // Préparer les données pour la mise à jour
      const updateData: {
        firstName?: string;
        lastName?: string;
        phone?: string;
      } = {};

      if (profileData.firstName && profileData.firstName !== user.firstName) {
        updateData.firstName = profileData.firstName;
      }
      if (profileData.lastName && profileData.lastName !== user.lastName) {
        updateData.lastName = profileData.lastName;
      }
      if (profileData.phone && profileData.phone !== user.phone) {
        updateData.phone = profileData.phone;
      }

      // Si rien n'a changé
      if (Object.keys(updateData).length === 0 && !imageFile) {
        toast.info('Aucune modification à enregistrer');
        setIsLoading(false);
        return;
      }

      // Mise à jour du profil via le store
      const result = await updateAdminProfile(updateData);

      if (!result) {
        toast.error(usersError || 'Erreur lors de la mise à jour');
        setIsLoading(false);
        return;
      }

      // Mettre à jour l'utilisateur localement
      updateUser({
        ...user,
        firstName: updateData.firstName || user.firstName,
        lastName: updateData.lastName || user.lastName,
        phone: updateData.phone || user.phone,
      });

      toast.success('Profil mis à jour avec succès');

      // Réinitialiser le champ de confirmation
      setProfileData(prev => ({
        ...prev,
        confirmPassword: '',
      }));
      setFieldErrors({});
      
      if (imageFile) {
        toast.info('La photo de profil sera mise à jour dans une version ultérieure');
        setImageFile(null);
      }
      
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      toast.error(usersError || 'Erreur lors de la mise à jour du profil');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("L'image ne doit pas dépasser 5MB");
        return;
      }

      if (!file.type.match(/image\/(jpeg|jpg|png|gif|webp)/)) {
        toast.error("Format d'image non supporté. Utilisez JPG, PNG, GIF ou WEBP");
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onload = e => {
        setProfileImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getInitials = () => {
    return `${(profileData.firstName?.charAt(0) || 'U')}${(profileData.lastName?.charAt(0) || '')}`.toUpperCase();
  };

  const isLoadingState = isLoading || usersLoading;

  return (
    <div className='min-h-screen p-4 md:p-6 lg:p-8'>
      <div className='max-w-5xl mx-auto space-y-4 md:space-y-6'>
        {/* Header */}
        <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
          <div>
            <h1 className='text-2xl md:text-3xl font-bold bg-linear-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent'>
              Mon Profil
            </h1>
            <p className='text-gray-500 mt-1 text-sm md:text-base'>
              Gérez vos informations personnelles
            </p>
          </div>
          {user?.role === 'ADMIN' && (
            <Badge variant='info' size='lg' className='w-fit'>
              <Shield className='h-3 w-3 md:h-4 md:w-4 mr-1' />
              Administrateur
            </Badge>
          )}
        </div>

        {/* Affichage des erreurs globales */}
        {usersError && (
          <Alert variant='destructive'>
            <AlertCircle className='h-4 w-4' />
            <AlertDescription>{usersError}</AlertDescription>
          </Alert>
        )}

        <div className='space-y-4 md:space-y-6'>
          {/* Photo de profil */}
          <Card className='overflow-hidden'>
            <CardHeader className='text-center pb-4'>
              <CardTitle className='text-lg'>Photo de profil</CardTitle>
              <CardDescription>
                Cliquez sur l'image pour la modifier
              </CardDescription>
            </CardHeader>
            <CardContent className='flex flex-col items-center space-y-4'>
              <div className='relative group'>
                <div className='relative w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden bg-linear-to-br from-blue-500 to-purple-600 shadow-lg transition-all duration-300 group-hover:scale-105'>
                  {profileImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileImage}
                      alt='Avatar'
                      className='w-full h-full object-cover'
                    />
                  ) : (
                    <div className='w-full h-full flex items-center justify-center text-white text-4xl md:text-5xl font-bold'>
                      {getInitials()}
                    </div>
                  )}
                </div>

                <label
                  htmlFor='avatar-upload'
                  className='absolute bottom-0 right-0 p-2 bg-blue-600 rounded-full text-white cursor-pointer shadow-lg transition-all duration-300 hover:bg-blue-700 hover:scale-110 active:scale-95'
                >
                  <Camera className='h-4 w-4 md:h-5 md:w-5' />
                  <input
                    id='avatar-upload'
                    type='file'
                    accept='image/*'
                    className='hidden'
                    onChange={handleImageChange}
                    disabled={isLoadingState}
                  />
                </label>
              </div>

              <p className='text-xs text-gray-500 text-center'>
                Formats supportés: JPG, PNG, GIF, WEBP
                <br />
                Taille max: 5MB
              </p>

              {imageFile && (
                <Alert variant='info' className='text-xs'>
                  <AlertCircle className='h-3 w-3' />
                  <AlertDescription>
                    Nouvelle photo prête à être enregistrée
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Formulaire */}
          <div className='space-y-4 md:space-y-6'>
            {/* Informations personnelles */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2 text-lg md:text-xl'>
                  <User className='h-5 w-5 text-blue-600' />
                  Informations personnelles
                </CardTitle>
                <CardDescription>
                  Mettez à jour vos informations de base
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div>
                    <Label htmlFor='firstName'>Prénom</Label>
                    <Input
                      id='firstName'
                      value={profileData.firstName || ''}
                      onChange={e =>
                        setProfileData({
                          ...profileData,
                          firstName: e.target.value,
                        })
                      }
                      placeholder='Votre prénom'
                      startIcon={<User className='h-4 w-4' />}
                      error={!!fieldErrors.firstName}
                      helperText={fieldErrors.firstName}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor='lastName'>Nom</Label>
                    <Input
                      id='lastName'
                      value={profileData.lastName || ''}
                      onChange={e =>
                        setProfileData({
                          ...profileData,
                          lastName: e.target.value,
                        })
                      }
                      placeholder='Votre nom'
                      startIcon={<User className='h-4 w-4' />}
                      error={!!fieldErrors.lastName}
                      helperText={fieldErrors.lastName}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor='email'>Email</Label>
                  <Input
                    id='email'
                    type='email'
                    value={profileData.email || ''}
                    disabled
                    startIcon={<Mail className='h-4 w-4' />}
                    className='bg-gray-50 cursor-not-allowed'
                    helperText="L'email ne peut pas être modifié"
                  />
                </div>

                <div>
                  <Label htmlFor='phone'>Téléphone</Label>
                  <Input
                    id='phone'
                    type='tel'
                    value={profileData.phone || ''}
                    onChange={e =>
                      setProfileData({ ...profileData, phone: e.target.value })
                    }
                    placeholder='+33 6 12 34 56 78'
                    startIcon={<Phone className='h-4 w-4' />}
                    error={!!fieldErrors.phone}
                    helperText={fieldErrors.phone || 'Format: +33 ou 06 ou 07'}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className='flex flex-col sm:flex-row gap-3 justify-end'>
              <Button
                variant='outline'
                onClick={() => {
                  if (user) {
                    setProfileData({
                      firstName: user.firstName || '',
                      lastName: user.lastName || '',
                      phone: user.phone || '',
                      email: user.email || '',
                      confirmPassword: '',
                    });
                    setProfileImage(user.avatarUrl || null);
                    setImageFile(null);
                    setFieldErrors({});
                    clearError();
                  }
                }}
                disabled={isLoadingState}
                className='w-full sm:w-auto'
              >
                Annuler
              </Button>

              <Button
                onClick={handleSaveProfile}
                disabled={isLoadingState}
                className='w-full sm:w-auto'
              >
                {isLoadingState ? (
                  <>
                    <div className='h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent' />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save className='h-4 w-4 mr-2' />
                    Enregistrer les modifications
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}