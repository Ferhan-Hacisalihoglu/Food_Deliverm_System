import DataUriParser from 'datauri/parser';
import path from 'path';

const getBuffer = (file: any) => {
    const parser = new DataUriParser();

    const exitName = path.extname(file.originalname).toString();

    return parser.format(exitName, file.buffer);
}

export default getBuffer;