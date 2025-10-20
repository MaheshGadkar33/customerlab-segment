import React, { useState, useCallback, useMemo } from 'react';
// Importing icons from lucide-react for a clean UI
import { Trash2, X, ChevronLeft, Save } from 'lucide-react';

// Define all possible schema options as constants
const ALL_SCHEMA_OPTIONS = [
  { label: 'First Name', value: 'first_name', type: 'User' },
  { label: 'Last Name', value: 'last_name', type: 'User' },
  { label: 'Gender', value: 'gender', type: 'User' },
  { label: 'Age', value: 'age', type: 'User' },
  { label: 'Account Name', value: 'account_name', type: 'Group' },
  { label: 'City', value: 'city', type: 'Group' },
  { label: 'State', value: 'state', type: 'Group' },
];


const formatSchemaForApi = (schemaArray) => {
  return schemaArray.map(item => ({
    [item.key]: item.label // This correctly maps the key/label pair to the required object format.
  }));
};

/**
 * Main application component.
 */
const App = () => {
  // State for controlling the modal visibility
  const [isModalOpen, setIsModalOpen] = useState(false);

  // State for the segment name input (Requirement 3)
  const [segmentName, setSegmentName] = useState('');

  // State for the currently selected schemas (the blue box content)
  const [selectedSchemas, setSelectedSchemas] = useState([]); // Start clean

  // State for the temporary selection in the 'Add schema to segment' dropdown
  const [tempSchemaSelection, setTempSchemaSelection] = useState('');

  // --- Derived State (Memoization) ---

  // Set of values (keys) that are currently selected in the blue box, used for filtering options
  const selectedKeys = useMemo(() => new Set(selectedSchemas.map(s => s.key)), [selectedSchemas]);

  // --- Handlers ---

  const handleOpenModal = useCallback(() => {
    setIsModalOpen(true);
    // Reset state upon opening the modal to ensure a clean start for the new segment
    setSegmentName('');
    setSelectedSchemas([]);
    setTempSchemaSelection('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // Handler for "+ Add new schema" link (Requirement 6)
  const handleAddSchema = useCallback(() => {
    if (tempSchemaSelection) {
      const newSchema = ALL_SCHEMA_OPTIONS.find(o => o.value === tempSchemaSelection);
      if (newSchema) {
        // Add the selected schema to the main list
        setSelectedSchemas(prev => [...prev, { key: newSchema.value, label: newSchema.label }]);

        // Reset the 'Add schema' dropdown (Requirement 8)
        setTempSchemaSelection('');
      }
    }
  }, [tempSchemaSelection]);

  // Handler for changing an already added schema in the blue box (Requirement 7)
  const handleSchemaChange = useCallback((index, newKeyValue) => {
    const newSchema = ALL_SCHEMA_OPTIONS.find(o => o.value === newKeyValue);
    if (!newSchema) return;

    // Update the schema at the specific index
    setSelectedSchemas(prev => {
      const newSchemas = [...prev];
      newSchemas[index] = { key: newSchema.value, label: newSchema.label };
      return newSchemas;
    });
  }, []);

  // Handler for removing a schema
  const handleRemoveSchema = useCallback((index) => {
    setSelectedSchemas(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Handler for saving the segment and sending data (Requirement 9)
  const handleSaveSegment = useCallback(async () => {
    if (!segmentName || selectedSchemas.length === 0) {
      console.error('Validation failed: Segment name and schema are required.');
      // Using alert here only because of the specific file generation rule (instead of a proper UI message)
      alert('Please enter a segment name and add at least one schema.');
      return;
    }

    // Construct the payload in the required format
    const payload = {
      segment_name: segmentName,
      schema: formatSchemaForApi(selectedSchemas),
    };


    const WEBHOOK_URL = 'https://webhook.site/YOUR_WEBHOOK_URL';

    console.log('--- Sending Payload ---');
    console.log('URL:', WEBHOOK_URL);
    console.log('Payload:', JSON.stringify(payload, null, 2));

    try {
      // *** FIX: UNCOMMENTED THE REAL FETCH CALL ***
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      console.log('--- Segment Saved Successfully ---');
      alert(`Segment saved successfully! Please check your webhook for the data. If data is not received, check the console for CORS errors.`);
      handleCloseModal();

    } catch (error) {
      console.error('API Error (Check URL and CORS status):', error);
      alert('An error occurred during saving. Check console for details, specifically for network or CORS issues.');
    }
  }, [segmentName, selectedSchemas, handleCloseModal]);


  // --- Sub-Components ---

  const SchemaDropdown = ({ schemaKey, onChange, index, onRemove }) => {
    const currentKey = schemaKey;
    const isTempDropdown = currentKey === '';

    // Filter options: Include the currently selected key (so it remains visible)
    // and all options that are NOT already selected by another dropdown.
    const dropdownOptions = ALL_SCHEMA_OPTIONS.filter(option =>
      option.value === currentKey || !selectedKeys.has(option.value) || isTempDropdown
    );

    // Ensure the 'Add schema to segment' placeholder is only shown for the temporary dropdown
    const placeholderText = "Add schema to segment";

    return (
      <div className="flex items-center space-x-2 py-1.5 transition-all">
        {/* Trait Type Indicator (Dot) */}
        {!isTempDropdown && (
          <div className={`w-2.5 h-2.5 rounded-full ${ALL_SCHEMA_OPTIONS.find(o => o.value === currentKey)?.type === 'User' ? 'bg-green-500' : 'bg-red-500'}`}></div>
        )}

        {/* Dropdown Input */}
        <select
          value={schemaKey}
          onChange={(e) => onChange(index, e.target.value)}
          className="flex-grow border border-gray-300 rounded-lg p-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white cursor-pointer appearance-none pr-8"
        >
          {isTempDropdown && <option value="" disabled>{placeholderText}</option>}
          {dropdownOptions.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {/* Delete Button (Only for schemas in the blue box) */}
        {!isTempDropdown && (
          <button
            onClick={() => onRemove(index)}
            className="p-2 text-gray-400 hover:text-red-500 rounded-full transition-colors"
            aria-label="Remove schema"
          >
            <Trash2 size={20} />
          </button>
        )}
      </div>
    );
  };

  // --- Main Render ---
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 sm:p-8 font-sans">
      <h1 className="text-3xl font-bold text-gray-800 mb-8 hidden sm:block">Segment Management Dashboard</h1>

      {/* Main Page Content (Requirement 1) */}
      <div className="w-full max-w-5xl bg-white shadow-xl rounded-xl p-6">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <h2 className="text-xl font-semibold text-gray-700">Audience View</h2>
          <button
            onClick={handleOpenModal}
            className="px-6 py-2 bg-green-500 text-white font-medium rounded-lg shadow-md hover:bg-indigo-700 transition duration-150"
          >
            Save segment
          </button>
        </div>
        <div className="mt-4 h-64 bg-gray-100 rounded-lg border border-dashed border-gray-300 flex items-center justify-center text-gray-500">
          Audience Data Table Placeholder
        </div>
      </div>

      {/* Modal / Popup Component (Requirement 2) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-start justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden h-full sm:h-auto">

            {/* Modal Header */}
            <div className="bg-gray-50 border-b border-gray-200 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-indigo-600 font-semibold">
                <ChevronLeft size={18} />
                <span>Saving Segment</span>
              </div>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 flex-grow overflow-y-auto">

              {/* Segment Name Input (Requirement 3) */}
              <div>
                <label htmlFor="segment-name" className="block text-lg font-medium text-gray-700 mb-1">
                  Enter the Name of the Segment
                </label>
                <input
                  id="segment-name"
                  type="text"
                  value={segmentName}
                  onChange={(e) => setSegmentName(e.target.value)}
                  placeholder="Name of the segment"
                  className="w-full border border-gray-300 rounded-lg p-3 text-gray-800 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                  required
                />
              </div>

              {/* Schema Builder Section */}
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  To save your segment, you need to add the schemas to build the query.
                </p>

                {/* Traits Legend */}
                <div className="flex space-x-4 text-sm font-medium">
                  <div className="flex items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 mr-2"></span>
                    <span>User Traits</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 mr-2"></span>
                    <span>Group Traits</span>
                  </div>
                </div>

                {/* Blue Box for SELECTED Schemas (Now only contains added items) */}
                <div className="border border-blue-500 bg-blue-50 rounded-lg p-3 space-y-1">
                  {selectedSchemas.map((schema, index) => (
                    <SchemaDropdown
                      key={schema.key + index} // Use key + index for better stability after removal
                      index={index}
                      schemaKey={schema.key}
                      onChange={handleSchemaChange}
                      onRemove={handleRemoveSchema}
                    />
                  ))}
                </div>

                {/* Dropdown for adding a new schema (Requirement 4 - Moved outside the blue box) */}
                <div className="pt-2">
                  <SchemaDropdown
                    schemaKey={tempSchemaSelection}
                    onChange={(_, value) => setTempSchemaSelection(value)}
                    index={-1}
                    onRemove={() => { }}
                  />
                </div>

                {/* Add New Schema Link (Requirement 5 & 6) */}
                <button
                  onClick={handleAddSchema}
                  disabled={!tempSchemaSelection}
                  className={`text-sm font-medium transition-colors duration-150 ${tempSchemaSelection
                    ? 'text-indigo-600 hover:text-indigo-800 cursor-pointer'
                    : 'text-gray-400 cursor-not-allowed'
                    }`}
                >
                  + Add new schema
                </button>

              </div>
            </div>

            {/* Modal Footer (Action Buttons) */}
            <div className="border-t border-gray-200 bg-white p-4 flex justify-end space-x-3">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-100 transition duration-150"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSegment}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg shadow-md hover:bg-indigo-700 transition duration-150 disabled:bg-indigo-300 disabled:cursor-not-allowed"
                disabled={!segmentName || selectedSchemas.length === 0}
              >
                <Save size={16} />
                <span>Save the Segment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
