require 'openssl'
require 'open3'
module MaJuSigning
  # Accept modern and legacy OpenSSL P12 exports without logging their contents.
  def self.read_bundle(path, password)
    begin
      bundle = OpenSSL::PKCS12.new(File.binread(path), password)
      return [bundle.key, bundle.certificate] if bundle.key && bundle.certificate
    rescue OpenSSL::PKCS12::PKCS12Error
      # OpenSSL 3 may require the legacy provider for older exports.
    end
    [[], ['-legacy']].each do |legacy|
      base = ['openssl', 'pkcs12', '-in', path, '-passin', 'env:MAJU_IMPORTED_P12_PASS'] + legacy
      env = {'MAJU_IMPORTED_P12_PASS' => password}
      cert_pem, _err, cert_status = Open3.capture3(env, *base, '-clcerts', '-nokeys')
      next unless cert_status.success?
      key_pem, _err, key_status = Open3.capture3(env, *base, '-nocerts', '-nodes')
      next unless key_status.success?
      return [OpenSSL::PKey.read(key_pem), OpenSSL::X509::Certificate.new(cert_pem)]
    end
    raise 'P12 konnte nicht entschlüsselt werden. Passwort/Secret prüfen; keine privaten Daten protokolliert.'
  end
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
