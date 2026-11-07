const QUOTE = '"';
const COMMA = ',';
const CARRIAGE_RETURN = '\r';
const LINE_FEED = '\n';
const BYTE_ORDER_MARK = /^\uFEFF/;

class CsvParser {
  records = [];
  currentRecord = [];
  currentField = '';
  isInsideQuotes = false;

  parse(text) {
    for (let position = 0; position < text.length; position += 1) {
      position += this.consumeCharacter(text[position], text[position + 1]);
    }
    this.finishInput();
    return this.records.filter(hasContent);
  }

  consumeCharacter(character, nextCharacter) {
    if (this.isInsideQuotes) return this.consumeQuotedCharacter(character, nextCharacter);
    return this.consumeUnquotedCharacter(character, nextCharacter);
  }

  consumeQuotedCharacter(character, nextCharacter) {
    if (character !== QUOTE) return this.appendToField(character);
    if (nextCharacter === QUOTE) return this.appendToField(QUOTE, 1);
    this.isInsideQuotes = false;
    return 0;
  }

  consumeUnquotedCharacter(character, nextCharacter) {
    if (character === QUOTE) return this.openQuotes();
    if (character === COMMA) return this.endField();
    if (character === CARRIAGE_RETURN || character === LINE_FEED) return this.endRecord(character, nextCharacter);
    return this.appendToField(character);
  }

  appendToField(character, extraCharactersConsumed = 0) {
    this.currentField += character;
    return extraCharactersConsumed;
  }

  openQuotes() {
    this.isInsideQuotes = true;
    return 0;
  }

  endField() {
    this.currentRecord.push(this.currentField);
    this.currentField = '';
    return 0;
  }

  endRecord(character, nextCharacter) {
    this.endField();
    this.records.push(this.currentRecord);
    this.currentRecord = [];
    return character === CARRIAGE_RETURN && nextCharacter === LINE_FEED ? 1 : 0;
  }

  finishInput() {
    const hasPendingContent = this.currentField !== '' || this.currentRecord.length > 0;
    if (!hasPendingContent) return;
    this.endField();
    this.records.push(this.currentRecord);
  }
}

function hasContent(record) {
  return record.length > 1 || record[0] !== '';
}

export function parseCsv(text) {
  return new CsvParser().parse(text.replace(BYTE_ORDER_MARK, ''));
}
