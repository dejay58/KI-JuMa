require 'xcodeproj'
require 'fileutils'
root = File.expand_path('..', __dir__)
project = Xcodeproj::Project.open(File.join(root, 'ios/MaJu.xcodeproj'))
target = project.targets.find { |t| t.name == 'MaJu' } or abort('MaJu target fehlt')
# Native code is local source; large Core ML weights are downloaded and verified on-device.
group = project.main_group.find_subpath('MaJuImageEngine', true)
%w[MaJuImages.swift MaJuImagesBridge.m].each do |name|
  destination = File.join(root, 'ios', name)
  FileUtils.cp(File.join(root, 'native', name), destination)
  ref = group.files.find { |f| f.path == name } || group.new_file(name)
  target.source_build_phase.add_file_reference(ref, true)
end
[
  ['https://github.com/apple/ml-stable-diffusion.git', 'StableDiffusion', {'kind'=>'revision', 'revision'=>'ea2805dc1945be20561c77e5f6d1d9a5a637cda2'}],
  ['https://github.com/weichsel/ZIPFoundation.git', 'ZIPFoundation', {'kind'=>'exactVersion', 'version'=>'0.9.19'}]
].each do |url, product, requirement|
  package = project.root_object.package_references.find { |p| p.repositoryURL == url }
  unless package
    package = project.new(Xcodeproj::Project::Object::XCRemoteSwiftPackageReference)
    package.repositoryURL = url; package.requirement = requirement
    project.root_object.package_references << package
  end
  dependency = target.package_product_dependencies.find { |d| d.product_name == product }
  unless dependency
    dependency = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
    dependency.package = package; dependency.product_name = product
    target.package_product_dependencies << dependency
    build = project.new(Xcodeproj::Project::Object::PBXBuildFile)
    build.product_ref = dependency
    target.frameworks_build_phase.files << build
  end
end
target.build_configurations.each { |c| c.build_settings['SWIFT_VERSION'] = '5.0' }
project.save
puts 'MaJu Core ML image engine and pinned Swift packages integrated.'
