require_relative '../fastlane/signing_material'
key = OpenSSL::PKey::RSA.new(2048)
raise 'Key roundtrip' unless MaJuSigning.key(key.to_pem).public_key.to_der == key.public_key.to_der
csr = OpenSSL::X509::Request.new(MaJuSigning.csr(key))
raise 'CSR invalid' unless csr.verify(key.public_key)
cert = OpenSSL::X509::Certificate.new
cert.version = 2; cert.serial = 1; cert.subject = cert.issuer = csr.subject
cert.public_key = key.public_key; cert.not_before = Time.now - 60; cert.not_after = Time.now + 3600
cert.sign(key, OpenSSL::Digest::SHA256.new)
raise 'Matching key rejected' unless MaJuSigning.matches?(cert, key)
raise 'Wrong key accepted' if MaJuSigning.matches?(cert, OpenSSL::PKey::RSA.new(2048))
cert.not_after = Time.now - 1
raise 'Expired certificate accepted' if MaJuSigning.matches?(cert, key)
puts 'Signing helper: key roundtrip, CSR signature, key match, wrong key and expiration checks passed.'

require 'tmpdir'
cert.not_after = Time.now + 3600
cert.sign(key, OpenSSL::Digest::SHA256.new)
Dir.mktmpdir('maju-p12-test-') do |dir|
  path = File.join(dir, 'test.p12')
  File.binwrite(path, OpenSSL::PKCS12.create('test-only-password', 'test', key, cert).to_der)
  loaded_key, loaded_cert = MaJuSigning.read_bundle(path, 'test-only-password')
  raise 'P12 roundtrip failed' unless loaded_cert.to_der == cert.to_der && MaJuSigning.matches?(loaded_cert, loaded_key)
  rejected = false
  begin
    MaJuSigning.read_bundle(path, 'wrong-test-password')
  rescue RuntimeError
    rejected = true
  end
  raise 'Wrong P12 password accepted' unless rejected
end
puts 'P12 helper: roundtrip and incorrect-password rejection passed.'
