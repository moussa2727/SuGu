'use client';

import { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Camera,
  Save,
  Key,
  Eye,
  EyeOff,
  Shield,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/src/components/ui/alert';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { useAuth } from '@/src/hooks/useAuth';
import { useProfile } from '@/src/hooks/useProfile';
import { useUsers } from '@/src/hooks/useUsers';
import { updateProfileSchema } from '@/src/validators/users';
import { toast } from 'sonner';

export default function ProfilePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { user } = useAuth();
  const { uploadAvatar, isLoading: profileLoading } = useProfile();
  const { updateAdminProfile } = useUsers();

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        password: '',
        confirmPassword: '',
      });
      setProfileImage(user.avatarUrl || null);
    }
  }, [user]);

  const validateForm = () => {
    const dataToValidate = {
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      phone: profileData.phone,
      password: profileData.password || undefined,
    };

    const result = updateProfileSchema.safeParse(dataToValidate);

    if (!result.success) {
      const newErrors: any = {};
      result.error.issues.forEach(issue => {
        const path = issue.path[0] as string;
        newErrors[path] = issue.message;
      });
      setErrors(newErrors);
      return false;
    }

    setErrors({
      firstName: '',
      lastName: '',
      phone: '',
      password: '',
      confirmPassword: '',
    });
    return true;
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
    try {
      // Upload image si nécessaire
      if (imageFile) {
        const uploadResult = await uploadAvatar(imageFile);
        if (uploadResult.error) {
          toast.error(uploadResult.error);
          setIsLoading(false);
          return;
        }
      }

      // Mise à jour du profil
      const result = await updateAdminProfile({
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        phone: profileData.phone,
        password: profileData.password || undefined,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Profil mis à jour avec succès');

      // Réinitialiser les champs mot de passe
      setProfileData(prev => ({
        ...prev,
        password: '',
        confirmPassword: '',
      }));
      setImageFile(null);
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      toast.error('Erreur lors de la mise à jour du profil');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validation du fichier
      if (file.size > 5 * 1024 * 1024) {
        toast.error("L'image ne doit pas dépasser 5MB");
        return;
      }

      if (!file.type.match(/image\/(jpeg|jpg|png|gif|webp)/)) {
        toast.error(
          "Format d'image non supporté. Utilisez JPG, PNG, GIF ou WEBP"
        );
        return;
      }

      setImageFile(file);

      // Créer un preview immédiat
      const reader = new FileReader();
      reader.onload = e => {
        setProfileImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getInitials = () => {
    return `${profileData.firstName.charAt(0)}${profileData.lastName.charAt(0)}`.toUpperCase();
  };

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
              Gérez vos informations personnelles et votre mot de passe
            </p>
          </div>
          {user?.role === 'ADMIN' && (
            <Badge variant='info' size='lg' className='w-fit'>
              <Shield className='h-3 w-3 md:h-4 md:w-4 mr-1' />
              Administrateur
            </Badge>
          )}
        </div>

        <div className='space-y-4 md:space-y-6'>
          {/* Photo de profil */}
          <Card hoverable className='overflow-hidden'>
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
                    disabled={profileLoading}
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
            <Card hoverable>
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
                      value={profileData.firstName}
                      onChange={e =>
                        setProfileData({
                          ...profileData,
                          firstName: e.target.value,
                        })
                      }
                      placeholder='Votre prénom'
                      startIcon={<User className='h-4 w-4' />}
                      error={!!errors.firstName}
                      helperText={errors.firstName}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor='lastName'>Nom</Label>
                    <Input
                      id='lastName'
                      value={profileData.lastName}
                      onChange={e =>
                        setProfileData({
                          ...profileData,
                          lastName: e.target.value,
                        })
                      }
                      placeholder='Votre nom'
                      startIcon={<User className='h-4 w-4' />}
                      error={!!errors.lastName}
                      helperText={errors.lastName}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor='email'>Email</Label>
                  <Input
                    id='email'
                    type='email'
                    value={profileData.email}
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
                    value={profileData.phone}
                    onChange={e =>
                      setProfileData({ ...profileData, phone: e.target.value })
                    }
                    placeholder='+33 6 12 34 56 78'
                    startIcon={<Phone className='h-4 w-4' />}
                    error={!!errors.phone}
                    helperText={errors.phone || 'Format: +33 ou 06 ou 07'}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Changement de mot de passe */}
            <Card hoverable>
              <CardHeader>
                <CardTitle className='flex items-center gap-2 text-lg md:text-xl'>
                  <Key className='h-5 w-5 text-blue-600' />
                  Sécurité
                </CardTitle>
                <CardDescription>
                  Modifiez votre mot de passe (laissez vide pour ne pas changer)
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div>
                  <Label htmlFor='password'>Nouveau mot de passe</Label>
                  <Input
                    id='password'
                    type={showPassword ? 'text' : 'password'}
                    value={profileData.password}
                    onChange={e =>
                      setProfileData({
                        ...profileData,
                        password: e.target.value,
                      })
                    }
                    placeholder='••••••••'
                    startIcon={<Key className='h-4 w-4' />}
                    endIcon={
                      <button
                        type='button'
                        onClick={() => setShowPassword(!showPassword)}
                        className='focus:outline-none'
                      >
                        {showPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </button>
                    }
                    error={!!errors.password}
                    helperText={errors.password || 'Minimum 6 caractères'}
                  />
                </div>

                <div>
                  <Label htmlFor='confirmPassword'>
                    Confirmer le mot de passe
                  </Label>
                  <Input
                    id='confirmPassword'
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={profileData.confirmPassword}
                    onChange={e =>
                      setProfileData({
                        ...profileData,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder='••••••••'
                    startIcon={<CheckCircle className='h-4 w-4' />}
                    endIcon={
                      <button
                        type='button'
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className='focus:outline-none'
                      >
                        {showConfirmPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </button>
                    }
                    error={!!errors.confirmPassword}
                    helperText={errors.confirmPassword}
                  />
                </div>

                {profileData.password &&
                  !errors.password &&
                  !errors.confirmPassword && (
                    <Alert variant='success' className='text-xs'>
                      <CheckCircle className='h-3 w-3' />
                      <AlertDescription>Mot de passe valide</AlertDescription>
                    </Alert>
                  )}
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
                      email: user.email || '',
                      phone: user.phone || '',
                      password: '',
                      confirmPassword: '',
                    });
                    setProfileImage(user.avatarUrl || null);
                    setImageFile(null);
                    setErrors({
                      firstName: '',
                      lastName: '',
                      phone: '',
                      password: '',
                      confirmPassword: '',
                    });
                  }
                }}
                disabled={isLoading}
                className='w-full sm:w-auto'
              >
                Annuler
              </Button>

              <Button
                onClick={handleSaveProfile}
                loading={isLoading}
                leftIcon={<Save className='h-4 w-4' />}
                glow
                className='w-full sm:w-auto'
              >
                Enregistrer les modifications
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
