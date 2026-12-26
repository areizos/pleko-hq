# Adds PlekoBridgeViewController.swift to the App target of the Xcode project (one time).
# Needs the "xcodeproj" gem. Run from _app/360:  ruby add-native-touches.rb
require 'xcodeproj'
proj = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = proj.targets.find { |t| t.name == 'App' }
abort 'Already added.' if app.source_build_phase.files_references.any? { |f| f.path.to_s.end_with?('PlekoBridgeViewController.swift') }
group = proj.main_group.find_subpath('App', true)
app.add_file_references([group.new_file('PlekoBridgeViewController.swift')])
proj.save
puts 'Added. Run npm run sync, then build as usual (team ID on the command line).'
