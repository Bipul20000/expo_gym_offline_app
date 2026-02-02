import * as FileSystem from 'expo-file-system/legacy';

export const saveImagePermanently = async (tempUri: string): Promise<string> => {
    try {
        // 1. Extract filename
        const filename = tempUri.split('/').pop();
        if (!filename) throw new Error("Invalid URI");

        // 2. Define new path
        const newPath = FileSystem.documentDirectory + 'photos/' + filename;

        // 3. Ensure dir exists
        const dirInfo = await FileSystem.getInfoAsync(FileSystem.documentDirectory + 'photos/');
        if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(FileSystem.documentDirectory + 'photos/', { intermediates: true });
        }

        // 4. Move file
        await FileSystem.moveAsync({
            from: tempUri,
            to: newPath
        });

        return newPath;
    } catch (error) {
        console.error("Error saving image permanently:", error);
        throw error;
    }
};
