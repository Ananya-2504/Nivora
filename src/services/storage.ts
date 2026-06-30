import { supabase } from '@/lib/supabase';

export const storageApi = {
  async uploadImage(file: File, bucket: string = 'issue-images'): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  },

  async uploadMultipleImages(files: File[]): Promise<string[]> {
    const uploadPromises = files.map(file => this.uploadImage(file));
    return Promise.all(uploadPromises);
  },

  async uploadVideo(file: File, bucket: string = 'issue-videos'): Promise<string> {
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error('Video must be under 100MB');
    }

    const fileExt = file.name.split('.').pop() || 'mp4';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        contentType: file.type || 'video/mp4',
      });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return publicUrl;
  },

  async deleteImage(path: string, bucket: string = 'issue-images'): Promise<void> {
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path]);

    if (error) throw error;
  },
};

export async function ensureStorageBuckets() {
  const { data: buckets } = await supabase.storage.listBuckets();

  const requiredBuckets = ['issue-images', 'issue-videos', 'avatars'];

  for (const bucketName of requiredBuckets) {
    if (!buckets?.find(b => b.name === bucketName)) {
      await supabase.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: bucketName === 'issue-videos' ? 100000000 : 10000000,
      });
    }
  }
}
