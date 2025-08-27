import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useFileUpload = (userId?: string) => {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const bucketName = (import.meta as any)?.env?.VITE_SUPABASE_BUCKET || 'uploadfiles';

  const uploadFile = async (file: File) => {
    if (!userId) {
      toast({
        title: "Authentication required",
        description: "Please sign in to upload files",
        variant: "destructive",
      });
      return null;
    }

    setUploading(true);
    try {
      if (file.size > 20 * 1024 * 1024) {
        throw new Error('File too large. Max size is 20MB.');
      }

      // 0) Preflight: verify bucket exists and you have access (select)
      const { error: listError } = await supabase.storage
        .from(bucketName)
        .list('', { limit: 1 });
      if (listError) {
        throw new Error(
          `Cannot access bucket "${bucketName}". Check bucket name and storage policies. Details: ${listError.message}`
        );
      }

      // 1) Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;

      // 2) Upload
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, { contentType: file.type || undefined });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // 3) Signed URL (works even if bucket not public)
      const { data: signedData, error: signedError } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days

      if (signedError) {
        throw new Error(`Signed URL failed: ${signedError.message}`);
      }

      toast({
        title: "File uploaded successfully",
        description: `${file.name} has been uploaded`,
      });

      return {
        path: uploadData!.path,
        url: signedData!.signedUrl,
        name: file.name,
        size: file.size,
        type: file.type
      };
    } catch (error: any) {
      console.error('Error uploading file:', error);
      toast({
        title: "Upload failed",
        description: (error?.message || "Failed to upload file. Please try again.") + ` (bucket: ${bucketName})`,
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  return {
    uploadFile,
    uploading,
  };
};
