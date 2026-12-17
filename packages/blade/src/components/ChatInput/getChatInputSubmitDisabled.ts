import type { BladeFileList } from '~components/FileUpload/types';

/**
 * True while there is no text and no file. Send is then the disabled secondary button.
 */
const getChatInputIsEmpty = (textValue: string, files: BladeFileList): boolean =>
  textValue.trim().length === 0 && files.length === 0;

const getChatInputSubmitDisabled = (textValue: string, files: BladeFileList): boolean => {
  const hasErrorFiles = files.some((f) => f.status === 'error' || f.status === 'uploading');
  return getChatInputIsEmpty(textValue, files) || hasErrorFiles;
};

export { getChatInputIsEmpty, getChatInputSubmitDisabled };
