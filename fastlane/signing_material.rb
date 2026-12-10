require 'openssl'
module MaJuSigning
  def self.key(pem)
    key = OpenSSL::PKey.read(pem)
    raise 'Ein privater RSA-Schlüssel mit mindestens 2048 Bit ist erforderlich.' unless key.is_a?(OpenSSL::PKey::RSA) && key.private? && key.n.num_bits >= 2048
    key
  end
  def self.csr(key)
    request = OpenSSL::X509::Request.new
    request.version = 0
    request.subject = OpenSSL::X509::Name.new([['CN', 'MaJu GitHub Signing']])
    request.public_key = key.public_key
    request.sign(key, OpenSSL::Digest::SHA256.new)
    request.to_pem
  end
  def self.matches?(certificate, key)
    certificate.public_key.to_der == key.public_key.to_der && certificate.not_after > Time.now && certificate.not_before <= Time.now
  end
end
