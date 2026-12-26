# Adds the Home Screen widget to the Xcode project (one time). Needs the "xcodeproj" Ruby gem:
#   gem install xcodeproj      (it also comes with CocoaPods)
# First copy ios/App/PlekoWidget/Secrets.example.swift to Secrets.swift and fill in the key.
# Run from _app/360:  ruby add-widget.rb
# Safe to run twice: it stops if the widget is already there. Never commit a team ID.
require 'xcodeproj'
path = 'ios/App/App.xcodeproj'
proj = Xcodeproj::Project.open(path)
abort 'Widget already added.' if proj.targets.any? { |t| t.name == 'PlekoWidget' }
app = proj.targets.find { |t| t.name == 'App' }

# 2. The widget itself.
w = proj.new_target(:app_extension, 'PlekoWidget', :ios, '16.0')
g = proj.main_group.new_group('PlekoWidget', 'PlekoWidget')
src = g.new_file('PlekoWidget.swift'); sec = g.new_file('Secrets.swift'); w.add_file_references([src, sec])
g.new_file('Info.plist'); g.new_file('Secrets.example.swift')
w.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'es.pleko.hq.widget'
  s['INFOPLIST_FILE'] = 'PlekoWidget/Info.plist'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['SWIFT_VERSION'] = '5.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0'
  s['MARKETING_VERSION'] = '1.0'
  s['CURRENT_PROJECT_VERSION'] = '1'
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['SKIP_INSTALL'] = 'YES'
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
end
%w[WidgetKit SwiftUI].each { |f| w.add_system_framework(f) }

# 3. Put the widget inside the app.
app.add_dependency(w)
embed = app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.symbol_dst_subfolder_spec = :plug_ins
embed.add_file_reference(w.product_reference).settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
proj.save
puts 'Widget added. Now build with your team ID on the command line (see README).'
