export default class MockOpenfort {
  iam = {
    getSession: jest.fn(),
  };

  createEncryptionSession = jest.fn();
}
