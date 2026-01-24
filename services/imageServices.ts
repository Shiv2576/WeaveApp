/*

This Exports :

cropImage
resizeImage

*/

import * as ImageManipulator from "expo-image-manipulator";
import { CropData, ResizeData } from "../types";

export const cropImage = async (uri: string, cropData: CropData) => {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ crop: cropData }],
    { compress: 1, format: ImageManipulator.SaveFormat.JPEG },
  );
  return result;
};

export const resizeImage = async (uri: string, resizeData: ResizeData) => {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: resizeData }],
    { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG },
  );
  return result;
};
