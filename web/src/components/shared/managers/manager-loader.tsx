import { Loader2 } from 'lucide-react';

interface ManagerLoaderProps {
  text?: string;
  size?: number;
}

export const ManagerLoader = ({
  text = 'Loading...',
  size = 24,
}: ManagerLoaderProps) => {
  return (
    <div className='flex flex-col items-center justify-center h-screen gap-4'>
      <Loader2 className='animate-spin text-primary' size={size} />
      {text && <p className='text-gray-500 text-sm animate-pulse'>{text}</p>}
    </div>
  );
};
