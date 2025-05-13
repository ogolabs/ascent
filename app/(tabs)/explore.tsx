import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Explore() {
  return (
    <SafeAreaView className='h-full bg-blue-300'>
      <Text className='text-white'>Explore</Text>
      <Link href="/sign-in">Sign In</Link>
    </SafeAreaView>
  );
}

